/**
 * Order Service (MySQL)
 */
const Razorpay = require('razorpay');
const crypto = require('crypto');
const env = require('../../../common/config/env.config');
const pool = require('../../../common/config/db.config');
const orderModel = require('../models/order.model');
const cartService = require('../../cart/services/cart.service');
const productRepository = require('../../product/models/product.model');
const userRepository = require('../../user/models/user.model');
const settingsService = require('../../settings/services/settings.service');
const inventoryService = require('../../inventory/services/inventory.service');
const offerService = require('../../offer/services/offer.service');
const emailService = require('../../../common/services/email.service');
const ApiError = require('../../../common/utils/ApiError');
const { resolvePagination, buildPaginationMeta } = require('../../../common/utils/pagination');
const { ORDER_STATUS } = require('../../../common/constants');

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Razorpay instance (lazy init)
let razorpay = null;
const getRazorpay = () => {
  if (!razorpay && env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) {
    razorpay = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpay;
};

const generateOrderId = () => {
  const date = new Date();
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const random = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `GH${ymd}${random}`;
};

class OrderService {
  // ─── Create order from cart ──────────────────────
  async createOrder(userId, { addressId, paymentMethod, customerNote, deliverySlotId, expectedTotal }) {
    // Fetch user's address from MySQL customer_addresses table
    const [addresses] = await pool.query(
      `SELECT ca.* FROM customer_addresses ca
       JOIN customers c ON ca.customer_id = c.id
       WHERE c.user_id = ? AND ca.id = ?`,
      [userId, addressId]
    );
    const address = addresses[0];
    if (!address) throw ApiError.badRequest('Delivery address not found');

    // Get user email for confirmation
    const [userRows] = await pool.query(
      'SELECT email FROM users WHERE id = ?',
      [userId]
    );
    const userEmail = userRows[0]?.email;

    const cart = await cartService.getCart(userId);
    if (!cart.items.length) throw ApiError.badRequest('Your cart is empty');

    const settings = await settingsService.getSettings();

    // Validate delivery slot
    let deliverySlotSnapshot = null;
    if (deliverySlotId) {
      const slot = await settingsService.getActiveSlotById(deliverySlotId);
      if (!slot) throw ApiError.badRequest('Selected delivery slot is not available');
      deliverySlotSnapshot = { label: slot.label, startTime: slot.startTime, endTime: slot.endTime };
    }

    // Sort cart items by product ID to prevent deadlocks when locking rows
    const sortedCartItems = [...cart.items].sort((a, b) => {
      const idA = a.productId || a.product?._id;
      const idB = b.productId || b.product?._id;
      if (idA === idB) return (a.variantId || 0) - (b.variantId || 0);
      return idA - idB;
    });

    // BEGIN TRANSACTION
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Verify availability + compute item totals with row locks
      const orderItems = [];

      for (const item of sortedCartItems) {
        const pId = item.productId || item.product?._id;
        
        // 1. Lock the product row
        const [pRows] = await conn.query('SELECT id, is_active, track_inventory, has_variants, stock FROM products WHERE id = ? FOR UPDATE', [pId]);
        const productRow = pRows[0];
        if (!productRow || !productRow.is_active) {
          throw ApiError.badRequest(`Product "${item.name}" is no longer available`);
        }

        let stock = productRow.stock;
        if (item.variantId && productRow.has_variants) {
          // 2. Lock the variant row if applicable
          const [vRows] = await conn.query('SELECT stock FROM product_variants WHERE id = ? AND product_id = ? FOR UPDATE', [item.variantId, pId]);
          if (!vRows[0]) {
            throw ApiError.badRequest(`Variant of "${item.name}" is no longer available`);
          }
          stock = vRows[0].stock;
        }

        if (productRow.track_inventory && stock < item.quantity) {
          throw ApiError.badRequest(`Only ${stock} units of "${item.name}" available`);
        }

        orderItems.push({
          product_id: productRow.id,
          variant_id: item.variantId || null,
          name: item.name,
          image: item.image,
          variantName: item.variantName || null,
          sku: item.sku || null,
          quantity: item.quantity,
          price: item.price,
          mrp: item.mrp,
        });
      }

      const subtotal = cart.summary.baseSubtotal;
      const mrpTotal = cart.summary.mrpTotal;
      const offerDiscount = cart.summary.offerDiscount;
      const couponDiscount = cart.summary.couponDiscount;
      const deliveryCharge = cart.summary.delivery;
      const total = cart.summary.finalTotal;

      // Validate expected total against final calculated total
      if (expectedTotal !== undefined && expectedTotal !== null) {
        if (Math.abs(total - Number(expectedTotal)) > 1) { 
          throw ApiError.badRequest('Your cart total has changed (e.g. a flash sale expired). Please review your new total in the cart.');
        }
      }

      // Minimum order check
      const discountedSubtotal = Math.max(0, subtotal - offerDiscount - couponDiscount);
      if (settings.minOrderAmount && discountedSubtotal < settings.minOrderAmount) {
        throw ApiError.badRequest(`Minimum order amount is ₹${settings.minOrderAmount}`);
      }

      const order = await orderModel.create({
        orderId: generateOrderId(),
        userId,
        items: orderItems,
        subtotal,
        mrpTotal,
        discount: cart.summary.productDiscount,
        offerDiscount,
        deliveryCharge,
        couponCode: cart.summary.couponCode || null,
        couponDiscount,
        total,
        deliveryAddress: {
          name: address.name,
          mobile: address.mobile,
          addressLine1: address.address_line1,
          addressLine2: address.address_line2,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          landmark: address.landmark,
        },
        deliverySlot: deliverySlotSnapshot,
        paymentMethod,
        paymentStatus: 'pending',
        expectedDeliveryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        customerNote: customerNote || null,
      }, conn);

      // Deduct stock
      await inventoryService.deductForOrder(order, null, conn);

      // Record promotion usage
      if (cart.summary.appliedOffer) {
        await conn.query('INSERT INTO promotion_usage (promotion_id, user_id, order_id) VALUES (?, ?, ?)', [cart.summary.appliedOffer.id, userId, order.id]);
      }
      if (cart.summary.appliedCoupon) {
        await conn.query('INSERT INTO promotion_usage (promotion_id, user_id, order_id) VALUES (?, ?, ?)', [cart.summary.appliedCoupon.id, userId, order.id]);
      }

      // Clear cart inside transaction (items are now locked in the order)
      const [cartRows] = await conn.query('SELECT id FROM carts WHERE user_id = ? FOR UPDATE', [userId]);
      if (cartRows.length > 0) {
        await conn.query('DELETE FROM cart_items WHERE cart_id = ? AND is_saved_for_later = 0', [cartRows[0].id]);
        await conn.query('UPDATE carts SET coupon_code = NULL, coupon_discount = 0, applied_offer_id = NULL WHERE id = ?', [cartRows[0].id]);
      }

      await conn.commit();

      // Auto-confirm COD orders; for online, confirmation happens after payment
      if (paymentMethod === 'cod') {
        if (userEmail) {
          emailService.sendOrderConfirmation(userEmail, order).catch(() => {});
        }
        return this.updateStatus(order.id, 'confirmed', null, 'Order confirmed (COD)');
      }

      return order;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  // ─── Razorpay: create payment order ─────────────
  async createRazorpayOrder(orderId, userId) {
    const rp = getRazorpay();
    if (!rp) throw ApiError.internal('Payment service not configured');

    // Verify ownership
    const order = await orderModel.findByIdForUser(orderId, userId);
    if (!order) throw ApiError.notFound('Order not found');

    // Prevent paying an already-paid order
    if (order.paymentStatus === 'paid') {
      throw ApiError.badRequest('This order has already been paid');
    }

    // Prevent paying a cancelled order
    if (order.status === 'cancelled') {
      throw ApiError.badRequest('This order has been cancelled');
    }

    // Idempotency: if a Razorpay order was already created, reuse it
    if (order.razorpayOrderId) {
      return {
        orderId: order.id,
        razorpayOrderId: order.razorpayOrderId,
        amount: Math.round(order.total * 100),
        currency: 'INR',
        keyId: env.RAZORPAY_KEY_ID,
      };
    }

    const rpOrder = await rp.orders.create({
      amount: Math.round(order.total * 100),
      currency: 'INR',
      receipt: order.orderId,
      notes: { orderId: order.orderId },
    });

    await orderModel.update(orderId, { razorpay_order_id: rpOrder.id });

    return {
      orderId: order.id,
      razorpayOrderId: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      keyId: env.RAZORPAY_KEY_ID,
    };
  }

  // ─── Razorpay: verify payment ────────────────────
  async verifyPayment({ orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature }, userId) {
    // 1. Verify signature using timing-safe comparison
    const expectedSig = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const sigBuffer = Buffer.from(razorpaySignature, 'hex');
    const expectedBuffer = Buffer.from(expectedSig, 'hex');

    if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
      throw ApiError.badRequest('Payment verification failed — invalid signature');
    }

    // 2. Verify order exists and belongs to the authenticated user
    const order = await orderModel.findByIdForUser(orderId, userId);
    if (!order) throw ApiError.notFound('Order not found');

    // 3. Verify the Razorpay order ID matches what we stored
    if (order.razorpayOrderId !== razorpayOrderId) {
      throw ApiError.badRequest('Payment verification failed — order mismatch');
    }

    // 4. Idempotency: if already paid with same payment ID, return success
    if (order.paymentStatus === 'paid' && order.razorpayPaymentId === razorpayPaymentId) {
      return order;
    }

    // 5. Prevent paying an already-paid order with a different payment
    if (order.paymentStatus === 'paid') {
      throw ApiError.badRequest('This order has already been paid');
    }

    // 6. Check for duplicate Razorpay payment ID across all orders
    const existingPayment = await orderModel.findByRazorpayPaymentId(razorpayPaymentId);
    if (existingPayment) {
      throw ApiError.conflict('This payment has already been processed');
    }

    // 7. Atomic update: payment + order status + clear cart in a transaction
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `UPDATE orders SET
          payment_status = 'paid',
          razorpay_payment_id = ?,
          razorpay_signature = ?,
          paid_at = NOW(),
          status = 'confirmed'
        WHERE id = ? AND payment_status != 'paid'`,
        [razorpayPaymentId, razorpaySignature, orderId]
      );

      await conn.query(
        'INSERT INTO order_timeline (order_id, status, message) VALUES (?, ?, ?)',
        [orderId, 'confirmed', 'Payment verified and confirmed']
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    // Send order confirmation email (fire-and-forget)
    const [userRows] = await pool.query('SELECT email FROM users WHERE id = ?', [userId]);
    const userEmail = userRows[0]?.email;
    if (userEmail) {
      const confirmedOrder = await orderModel.findById(orderId);
      emailService.sendOrderConfirmation(userEmail, confirmedOrder).catch(() => {});
    }

    return orderModel.findById(orderId);
  }

  // ─── Switch payment method to COD ───────────────
  async switchPaymentToCOD(orderId, userId) {
    const order = await orderModel.findByIdForUser(orderId, userId);
    if (!order) throw ApiError.notFound('Order not found');

    if (order.paymentStatus === 'paid') {
      throw ApiError.badRequest('This order is already paid');
    }
    if (order.status === 'cancelled') {
      throw ApiError.badRequest('This order has been cancelled');
    }
    if (order.paymentMethod === 'cod') {
      return order; // Already COD
    }

    // Check 24-hour deadline
    const createdAt = new Date(order.createdAt);
    const deadline = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000);
    if (new Date() > deadline) {
      // Auto-cancel expired order
      await this.cancelOrder(orderId, userId, 'Payment not received within 24 hours');
      throw ApiError.badRequest('This order has expired. Payment was not received within 24 hours.');
    }

    await orderModel.update(orderId, { payment_method: 'cod', payment_status: 'pending' });
    await orderModel.addTimeline(orderId, 'confirmed', 'Payment method switched to Cash on Delivery');

    // Confirm the order (same as COD flow)
    return this.updateStatus(orderId, 'confirmed', null, 'Order confirmed (COD)');
  }

  // ─── Cancel expired unpaid orders ───────────────
  async cancelExpiredOrders() {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [rows] = await pool.query(
      `SELECT id, user_id FROM orders 
       WHERE payment_method = 'online' 
       AND payment_status = 'pending' 
       AND status = 'pending'
       AND created_at < ?`,
      [cutoff]
    );

    let cancelled = 0;
    for (const row of rows) {
      try {
        await this.cancelOrder(row.id, row.user_id, 'Payment not received within 24 hours', false);
        cancelled++;
      } catch (err) {
        console.error(`Failed to auto-cancel order ${row.id}:`, err.message);
      }
    }
    return { cancelled };
  }

  // ─── Get user orders ─────────────────────────────
  async getUserOrders(userId, query = {}) {
    const { page, limit } = resolvePagination(query);
    const { orders, total } = await orderModel.findByUser(userId, {
      page, limit, status: query.status,
    });
    return { orders, meta: buildPaginationMeta(total, page, limit) };
  }

  async getOrderById(orderId, userId = null) {
    const order = await orderModel.findById(orderId);
    if (!order) throw ApiError.notFound('Order not found');
    if (userId && order.user_id !== userId) throw ApiError.notFound('Order not found');
    return order;
  }

  async getOrderByOrderId(orderId, userId = null) {
    const order = await orderModel.findByOrderId(orderId, userId);
    if (!order) throw ApiError.notFound('Order not found');
    return order;
  }

  async getOrderByRazorpayOrderId(razorpayOrderId) {
    const order = await orderModel.findByRazorpayOrderId(razorpayOrderId);
    return order;
  }

  // ─── Admin: all orders ───────────────────────────
  async getAllOrders(query = {}) {
    const { page, limit } = resolvePagination(query);
    const { orders, total } = await orderModel.findAll({
      page, limit,
      status: query.status,
      paymentStatus: query.paymentStatus,
      paymentMethod: query.paymentMethod,
      deliveryAgent: query.deliveryAgent,
      userId: query.userId,
      search: query.search,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
      minTotal: query.minTotal,
      maxTotal: query.maxTotal,
      customer: query.customer,
      itemCount: query.itemCount,
      couponCode: query.couponCode,
      slotLabel: query.slotLabel,
    });
    return { orders, meta: buildPaginationMeta(total, page, limit) };
  }

  // ─── Update status ───────────────────────────────
  async updateStatus(orderId, status, adminId = null, message = null) {
    const order = await orderModel.findById(orderId);
    if (!order) throw ApiError.notFound('Order not found');

    if (order.status === status) return order;

    // S1: Enforce status transition validation
    const validTransitions = {
      [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
      [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PACKED, ORDER_STATUS.CANCELLED],
      [ORDER_STATUS.PACKED]: [ORDER_STATUS.READY_FOR_DISPATCH, ORDER_STATUS.OUT_FOR_DELIVERY, ORDER_STATUS.CANCELLED],
      [ORDER_STATUS.READY_FOR_DISPATCH]: [ORDER_STATUS.OUT_FOR_DELIVERY, ORDER_STATUS.CANCELLED],
      [ORDER_STATUS.OUT_FOR_DELIVERY]: [ORDER_STATUS.DELIVERED, ORDER_STATUS.RETURNED, ORDER_STATUS.CANCELLED],
      [ORDER_STATUS.DELIVERED]: [ORDER_STATUS.RETURNED, ORDER_STATUS.REFUNDED],
      [ORDER_STATUS.CANCELLED]: [],
      [ORDER_STATUS.RETURNED]: [ORDER_STATUS.REFUNDED],
      [ORDER_STATUS.REFUNDED]: []
    };

    if (!validTransitions[order.status]?.includes(status)) {
      throw ApiError.badRequest(`Invalid status transition from ${order.status} to ${status}`);
    }

    const updates = { status };
    if (status === ORDER_STATUS.DELIVERED) updates.delivered_at = new Date();

    await orderModel.update(orderId, updates);
    await orderModel.addTimeline(orderId, status, message || `Order ${status}`, adminId);

    // Email notifications
    const userEmail = order.user?.email;
    if (userEmail) {
      if (status === ORDER_STATUS.PACKED) emailService.sendOrderPacked(userEmail, order).catch(() => {});
      else if (status === ORDER_STATUS.OUT_FOR_DELIVERY) emailService.sendOutForDelivery(userEmail, order).catch(() => {});
      else if (status === ORDER_STATUS.DELIVERED) emailService.sendDelivered(userEmail, order).catch(() => {});
      else if (status === ORDER_STATUS.REFUNDED) emailService.sendRefundProcessed(userEmail, order).catch(() => {});
    }

    return orderModel.findById(orderId);
  }

  // ─── Revert status ──────────────────────────────
  async revertStatus(orderId, status, adminId = null, message = null) {
    const order = await orderModel.findById(orderId);
    if (!order) throw ApiError.notFound('Order not found');

    if (order.status === status) return order;

    // Enforce valid revert transitions
    const validReverts = {
      [ORDER_STATUS.DELIVERED]: [ORDER_STATUS.OUT_FOR_DELIVERY],
      [ORDER_STATUS.OUT_FOR_DELIVERY]: [ORDER_STATUS.READY_FOR_DISPATCH, ORDER_STATUS.PACKED],
      [ORDER_STATUS.READY_FOR_DISPATCH]: [ORDER_STATUS.PACKED],
      [ORDER_STATUS.PACKED]: [ORDER_STATUS.CONFIRMED],
      [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PENDING],
      [ORDER_STATUS.CANCELLED]: [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED], // Allows undoing a cancellation
      [ORDER_STATUS.RETURNED]: [ORDER_STATUS.DELIVERED]
    };

    if (!validReverts[order.status]?.includes(status)) {
      throw ApiError.badRequest(`Cannot revert status from ${order.status} to ${status}`);
    }

    const previousStatus = order.status;
    const updates = { status };
    if (order.status === ORDER_STATUS.DELIVERED) updates.delivered_at = null;

    await orderModel.update(orderId, updates);
    await orderModel.addTimeline(orderId, status, message || `Status reverted to ${status}`, adminId);

    const updatedOrder = await orderModel.findById(orderId);
    const userEmail = updatedOrder.user?.email;
    if (userEmail) {
      emailService.sendRevertStatus(userEmail, updatedOrder, previousStatus, status).catch(() => {});
    }

    return updatedOrder;
  }

  // ─── Assign Delivery Agent ───────────────────────
  async assignDeliveryAgent(orderId, agent) {
    const order = await orderModel.findById(orderId);
    if (!order) throw ApiError.notFound('Order not found');

    await orderModel.update(orderId, { delivery_agent: agent });
    await orderModel.addTimeline(orderId, order.status, `Delivery agent assigned: ${agent}`);
    return orderModel.findById(orderId);
  }

  // ─── Cancel order ────────────────────────────────
  async cancelOrder(orderId, userId, reason, isAdmin = false) {
    let order;
    if (isAdmin) {
      order = await orderModel.findById(orderId);
    } else {
      order = await orderModel.findById(orderId);
      if (order && order.user_id !== userId) order = null;
    }
    if (!order) throw ApiError.notFound('Order not found');

    const cancellableStatuses = ['pending', 'confirmed', 'packed'];
    if (!cancellableStatuses.includes(order.status)) {
      throw ApiError.badRequest('Order cannot be cancelled at this stage');
    }

    // Restock
    await inventoryService.restockForOrder(order, 'Order cancelled', isAdmin ? userId : null);

    const updates = {
      status: 'cancelled',
      cancellation_reason: reason || null,
      cancelled_by: isAdmin ? 'admin' : 'customer',
      cancelled_at: new Date(),
    };

    if (order.paymentStatus === 'paid') {
      const rp = getRazorpay();
      if (rp && order.razorpayPaymentId) {
        try {
          await rp.payments.refund(order.razorpayPaymentId, {
            amount: Math.round(order.total * 100),
            notes: { orderId: order.orderId }
          });
        } catch (error) {
          console.error('Razorpay refund failed', error);
          throw ApiError.internal('Failed to process refund with payment gateway');
        }
      }
      
      updates.refund_amount = order.total;
      updates.payment_status = 'refunded';
    }

    await orderModel.update(orderId, updates);
    await orderModel.addTimeline(orderId, 'cancelled', reason || 'Order cancelled');

    return orderModel.findById(orderId);
  }

  // ─── Pipeline (count by status for admin) ────────
  async getPipeline() {
    return orderModel.countByStatus();
  }

  // ─── Dashboard stats ────────────────────────────
  async getStats(params = {}) {
    const stats = await orderModel.getStats(params);
    const settings = await settingsService.getSettings();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const oneWeekAgo = new Date(today);
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    // Supplement with totals from other modules
    const [[customerCount]] = await pool.query("SELECT COUNT(*) AS cnt FROM users WHERE role = 'customer'");
    const [[lastWeekCustomerCount]] = await pool.query(
      "SELECT COUNT(*) AS cnt FROM users WHERE role = 'customer' AND created_at < ?", [oneWeekAgo]
    );
    const [[newThisWeek]] = await pool.query(
      "SELECT COUNT(*) AS cnt FROM users WHERE role = 'customer' AND created_at >= ?", [oneWeekAgo]
    );
    const [[newToday]] = await pool.query(
      "SELECT COUNT(*) AS cnt FROM users WHERE role = 'customer' AND created_at >= ?", [today]
    );
    const [[productCount]] = await pool.query("SELECT COUNT(*) AS cnt FROM products WHERE is_active = 1");
    
    // Proper count including variants
    const [[{ lowStockCount }]] = await pool.query(`
      SELECT (
        (SELECT COUNT(*) FROM products WHERE is_active = 1 AND track_inventory = 1 AND has_variants = 0 AND stock > 0 AND stock <= low_stock_threshold) +
        (SELECT COUNT(*) FROM product_variants pv JOIN products p ON pv.product_id = p.id WHERE p.is_active = 1 AND p.track_inventory = 1 AND pv.stock > 0 AND pv.stock <= p.low_stock_threshold)
      ) as lowStockCount
    `);

    // Proper rows including variants
    const [lowStockRows] = await pool.query(`
      SELECT name, stock, low_stock_threshold AS threshold
      FROM products
      WHERE is_active = 1 AND track_inventory = 1 AND has_variants = 0 AND stock > 0 AND stock <= low_stock_threshold
      UNION ALL
      SELECT CONCAT(p.name, ' - ', pv.name) as name, pv.stock, p.low_stock_threshold AS threshold
      FROM product_variants pv
      JOIN products p ON pv.product_id = p.id
      WHERE p.is_active = 1 AND p.track_inventory = 1 AND pv.stock > 0 AND pv.stock <= p.low_stock_threshold
      ORDER BY stock ASC
      LIMIT 10
    `);

    return {
      ...stats,
      totalCustomers: customerCount.cnt,
      lastWeekCustomers: lastWeekCustomerCount.cnt,
      newCustomersThisWeek: newThisWeek.cnt,
      newCustomersToday: newToday.cnt,
      totalProducts: productCount.cnt,
      lowStockCount: Number(lowStockCount),
      yesterdayLowStock: Number(lowStockCount), // static baseline; could track historically
      lowStockItems: lowStockRows.map(p => ({
        name: p.name,
        stock: p.stock,
        threshold: p.threshold,
      })),
      monthlyGoal: settings.monthlyRevenueGoal,
      avgOrderTarget: settings.aovTarget,
    };
  }
}

module.exports = new OrderService();
