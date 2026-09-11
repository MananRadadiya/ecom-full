/**
 * Order Repository (MySQL)
 */
const pool = require('../../../common/config/db.config');

class OrderRepository {
  // ─── Shape helpers ───────────────────────────────
  _shapeOrder(row) {
    if (!row) return null;
    return {
      ...row,
      _id: row.id,
      orderId: row.order_id,
      userId: row.user_id,
      mrpTotal: Number(row.mrp_total),
      subtotal: Number(row.subtotal),
      discount: Number(row.discount),
      offerDiscount: Number(row.offer_discount),
      deliveryCharge: Number(row.delivery_charge),
      total: Number(row.total),
      couponCode: row.coupon_code,
      couponDiscount: Number(row.coupon_discount),
      paymentMethod: row.payment_method,
      paymentStatus: row.payment_status,
      razorpayOrderId: row.razorpay_order_id,
      razorpayPaymentId: row.razorpay_payment_id,
      razorpaySignature: row.razorpay_signature,
      paidAt: row.paid_at,
      expectedDeliveryDate: row.expected_delivery_date,
      deliveredAt: row.delivered_at,
      deliveryAgent: row.delivery_agent,
      trackingNumber: row.tracking_number,
      cancellationReason: row.cancellation_reason,
      cancelledBy: row.cancelled_by,
      cancelledAt: row.cancelled_at,
      refundAmount: Number(row.refund_amount),
      customerNote: row.customer_note,
      adminNote: row.admin_note,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      deliveryAddress: {
        name: row.address_name,
        mobile: row.address_mobile,
        addressLine1: row.address_line1,
        addressLine2: row.address_line2,
        city: row.address_city,
        state: row.address_state,
        pincode: row.address_pincode,
        landmark: row.address_landmark,
      },
      deliverySlot: row.slot_label ? {
        label: row.slot_label,
        startTime: row.slot_start_time,
        endTime: row.slot_end_time,
      } : null,
      // Populated by _attachChildren
      user: row.user_name ? { _id: row.user_id, name: row.user_name, email: row.user_email, mobile: row.user_mobile } : undefined,
    };
  }

  async _attachChildren(order, conn = null) {
    if (!order) return null;

    const [items] = await (conn || pool).query(
      `SELECT oi.*, oi.id AS _id, oi.product_id, oi.variant_id AS variantId,
              oi.variant_name AS variantName,
              p.name AS product_name, p.slug AS product_slug, p.thumbnail AS product_thumbnail
       FROM order_items oi
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ?`,
      [order.id]
    );
    order.items = items.map(i => ({
      _id: i._id,
      product: i.product_id,
      product_id: i.product_id,
      productInfo: { _id: i.product_id, name: i.product_name, slug: i.product_slug, thumbnail: i.product_thumbnail },
      variantId: i.variantId,
      name: i.name,
      image: i.image,
      variantName: i.variantName || i.variant_name || null,
      packLabel: i.variantName || i.variant_name || null,
      sku: i.sku,
      quantity: i.quantity,
      price: Number(i.price),
      mrp: Number(i.mrp),
    }));

    const [timeline] = await (conn || pool).query(
      `SELECT ot.*, ot.created_at AS timestamp FROM order_timeline ot WHERE ot.order_id = ? ORDER BY ot.created_at ASC`,
      [order.id]
    );
    order.timeline = timeline;

    return order;
  }

  // ─── Create ──────────────────────────────────────
  async create(data, conn = null) {
    const isExternalConn = !!conn;
    if (!conn) conn = await pool.getConnection();
    try {
      if (!isExternalConn) await conn.beginTransaction();

      const [result] = await conn.query(
        `INSERT INTO orders (
          order_id, user_id, subtotal, mrp_total, discount, offer_discount,
          delivery_charge, total, coupon_code, coupon_discount,
          address_name, address_mobile, address_line1, address_line2,
          address_city, address_state, address_pincode, address_landmark,
          slot_label, slot_start_time, slot_end_time,
          status, payment_method, payment_status, expected_delivery_date,
          customer_note
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.orderId, data.userId, data.subtotal, data.mrpTotal, data.discount || 0,
          data.offerDiscount || 0, data.deliveryCharge || 0, data.total,
          data.couponCode || null, data.couponDiscount || 0,
          data.deliveryAddress.name, data.deliveryAddress.mobile,
          data.deliveryAddress.addressLine1, data.deliveryAddress.addressLine2 || null,
          data.deliveryAddress.city, data.deliveryAddress.state,
          data.deliveryAddress.pincode, data.deliveryAddress.landmark || null,
          data.deliverySlot?.label || null, data.deliverySlot?.startTime || null, data.deliverySlot?.endTime || null,
          data.status || 'pending', data.paymentMethod, data.paymentStatus || 'pending',
          data.expectedDeliveryDate || null, data.customerNote || null,
        ]
      );
      const orderId = result.insertId;

      // Insert items
      for (const item of data.items) {
        await conn.query(
          `INSERT INTO order_items (order_id, product_id, variant_id, name, image, variant_name, sku, quantity, price, mrp)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [orderId, item.product_id || item.product, item.variant_id || item.variantId || null,
           item.name, item.image || null, item.variantName || item.variant_name || null,
           item.sku || null, item.quantity, item.price, item.mrp]
        );
      }

      // Insert initial timeline entry
      await conn.query(
        'INSERT INTO order_timeline (order_id, status, message) VALUES (?, ?, ?)',
        [orderId, 'pending', 'Order placed successfully']
      );

      if (!isExternalConn) await conn.commit();
      return this.findById(orderId, isExternalConn ? conn : null);
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  // ─── Find by internal ID ────────────────────────
  async findById(id, conn = null) {
    const [rows] = await (conn || pool).query(
      `SELECT o.*, u.name AS user_name, u.email AS user_email, u.mobile AS user_mobile
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`,
      [id]
    );
    const order = this._shapeOrder(rows[0]);
    return this._attachChildren(order);
  }

  // ─── Find by human-readable order ID ─────────────
  async findByOrderId(orderId, userId = null) {
    let query = `SELECT o.*, u.name AS user_name, u.email AS user_email, u.mobile AS user_mobile
                 FROM orders o LEFT JOIN users u ON o.user_id = u.id
                 WHERE o.order_id = ?`;
    const params = [orderId];
    if (userId) { query += ' AND o.user_id = ?'; params.push(userId); }

    const [rows] = await pool.query(query, params);
    const order = this._shapeOrder(rows[0]);
    return this._attachChildren(order);
  }

  // ─── Find by internal ID + user ownership ───────
  async findByIdForUser(id, userId) {
    const [rows] = await pool.query(
      `SELECT o.*, u.name AS user_name, u.email AS user_email, u.mobile AS user_mobile
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       WHERE o.id = ? AND o.user_id = ?`,
      [id, userId]
    );
    const order = this._shapeOrder(rows[0]);
    return this._attachChildren(order);
  }

  // ─── Check if Razorpay payment ID already exists ─
  async findByRazorpayPaymentId(razorpayPaymentId) {
    const [rows] = await pool.query(
      'SELECT id, order_id, payment_status FROM orders WHERE razorpay_payment_id = ?',
      [razorpayPaymentId]
    );
    return rows[0] || null;
  }

  // ─── Find by Razorpay Order ID ─
  async findByRazorpayOrderId(razorpayOrderId) {
    const [rows] = await pool.query(
      'SELECT * FROM orders WHERE razorpay_order_id = ?',
      [razorpayOrderId]
    );
    if (!rows.length) return null;
    return this._shapeOrder(rows[0]);
  }

  // ─── User orders (paginated) ─────────────────────
  async findByUser(userId, { page = 1, limit = 20, status } = {}) {
    const offset = (page - 1) * limit;
    let where = 'o.user_id = ?';
    const params = [userId];
    if (status) { where += ' AND o.status = ?'; params.push(status); }

    const [rows] = await pool.query(
      `SELECT o.* FROM orders o WHERE ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [countResult] = await pool.query(
      `SELECT COUNT(*) AS total FROM orders o WHERE ${where}`,
      params
    );

    const orders = [];
    for (const row of rows) {
      const shaped = this._shapeOrder(row);
      await this._attachChildren(shaped);
      orders.push(shaped);
    }
    return { orders, total: countResult[0].total };
  }

  // ─── Admin: all orders (paginated) ───────────────
  async findAll({
    page = 1,
    limit = 15,
    status,
    paymentStatus,
    paymentMethod,
    deliveryAgent,
    userId,
    search,
    dateFrom,
    dateTo,
    minTotal,
    maxTotal,
    customer,
    itemCount,
    couponCode,
    slotLabel,
  } = {}) {
    const offset = (page - 1) * limit;
    let where = '1=1';
    const params = [];

    if (status) {
      where += ' AND o.status = ?';
      params.push(status);
    }

    if (paymentStatus) {
      const parts = String(paymentStatus)
        .split(',')
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);
      const orClauses = [];
      for (const p of parts) {
        if (p === 'cod') {
          orClauses.push("o.payment_method = 'cod'");
        } else if (p === 'online') {
          orClauses.push("(o.payment_method != 'cod' OR o.payment_method IS NULL)");
        } else if (['paid', 'pending', 'failed', 'refunded'].includes(p)) {
          orClauses.push('o.payment_status = ?');
          params.push(p);
        }
      }
      if (orClauses.length > 0) {
        where += ` AND (${orClauses.join(' OR ')})`;
      }
    }

    if (paymentMethod) {
      if (paymentMethod === 'cod') {
        where += " AND o.payment_method = 'cod'";
      } else if (paymentMethod === 'online') {
        where += " AND (o.payment_method != 'cod' OR o.payment_method IS NULL)";
      }
    }

    if (deliveryAgent) {
      if (deliveryAgent === 'unassigned') {
        where += " AND (o.delivery_agent IS NULL OR o.delivery_agent = '')";
      } else {
        where += ' AND o.delivery_agent = ?';
        params.push(deliveryAgent);
      }
    }

    if (userId) {
      where += ' AND o.user_id = ?';
      params.push(userId);
    }

    if (dateFrom) {
      where += ' AND o.created_at >= ?';
      params.push(dateFrom);
    }
    if (dateTo) {
      where += ' AND o.created_at <= ?';
      params.push(dateTo);
    }

    if (minTotal !== undefined && minTotal !== null && minTotal !== '') {
      where += ' AND o.total >= ?';
      params.push(Number(minTotal));
    }
    if (maxTotal !== undefined && maxTotal !== null && maxTotal !== '') {
      where += ' AND o.total <= ?';
      params.push(Number(maxTotal));
    }

    if (customer) {
      where += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.mobile LIKE ? OR o.address_name LIKE ? OR o.address_mobile LIKE ?)';
      params.push(`%${customer}%`, `%${customer}%`, `%${customer}%`, `%${customer}%`, `%${customer}%`);
    }

    if (search) {
      where += ' AND (o.order_id LIKE ? OR u.name LIKE ? OR u.email LIKE ? OR u.mobile LIKE ? OR o.address_name LIKE ? OR o.address_mobile LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (couponCode) {
      if (couponCode === 'any') {
        where += " AND (o.coupon_code IS NOT NULL AND o.coupon_code != '')";
      } else {
        where += ' AND o.coupon_code = ?';
        params.push(couponCode);
      }
    }

    if (slotLabel) {
      where += ' AND o.slot_label = ?';
      params.push(slotLabel);
    }

    if (itemCount) {
      if (itemCount === '1') {
        where += ' AND (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) = 1';
      } else if (itemCount === '2-5') {
        where += ' AND (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) BETWEEN 2 AND 5';
      } else if (itemCount === '5+') {
        where += ' AND (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) >= 5';
      }
    }

    const [rows] = await pool.query(
      `SELECT o.*, u.name AS user_name, u.email AS user_email, u.mobile AS user_mobile
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       WHERE ${where}
       ORDER BY o.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [countResult] = await pool.query(
      `SELECT COUNT(*) AS total FROM orders o LEFT JOIN users u ON o.user_id = u.id WHERE ${where}`,
      params
    );

    const orders = rows.map(r => {
      const o = this._shapeOrder(r);
      // For list views, attach item count without full children
      return o;
    });

    // Attach item counts for list views
    for (const o of orders) {
      const [items] = await pool.query(
        'SELECT COUNT(*) AS cnt FROM order_items WHERE order_id = ?',
        [o.id]
      );
      o.itemCount = items[0].cnt;
      o.items = new Array(items[0].cnt); // Sized array so .length works in frontend
    }

    return { orders, total: countResult[0].total };
  }

  // ─── Update fields on an order ───────────────────
  async update(id, updates) {
    const sets = [];
    const params = [];
    for (const [key, value] of Object.entries(updates)) {
      sets.push(`${key} = ?`);
      params.push(value);
    }
    if (sets.length === 0) return;
    params.push(id);
    await pool.query(`UPDATE orders SET ${sets.join(', ')} WHERE id = ?`, params);
  }

  // ─── Add timeline entry ──────────────────────────
  async addTimeline(orderId, status, message, updatedBy = null) {
    await pool.query(
      'INSERT INTO order_timeline (order_id, status, message, updated_by) VALUES (?, ?, ?, ?)',
      [orderId, status, message || `Order ${status}`, updatedBy]
    );
  }

  // ─── Pipeline counts ────────────────────────────
  async countByStatus(conn = null) {
    const [rows] = await (conn || pool).query(
      'SELECT status, COUNT(*) AS count FROM orders GROUP BY status'
    );
    const result = {};
    for (const row of rows) {
      result[row.status] = row.count;
    }
    return result;
  }

  // ─── Dashboard stats ────────────────────────────
  async getStats({ from, to } = {}, conn = null) {
    const db = conn || pool;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastMonthEnd = new Date(thisMonthStart);
    lastMonthEnd.setMilliseconds(-1);

    const oneWeekAgo = new Date(today);
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const validStatus = "status NOT IN ('cancelled','returned','refunded')";
    const validPayment = "payment_status NOT IN ('failed','refunded')";

    // ── Date range filters ──
    const hasRange = from && to;
    const rangeStart = hasRange ? new Date(from) : null;
    const rangeEnd = hasRange ? new Date(to) : null;
    if (rangeEnd) rangeEnd.setHours(23, 59, 59, 999);

    const rangeClause = hasRange ? 'AND created_at >= ? AND created_at <= ?' : '';
    const rangeParams = hasRange ? [rangeStart, rangeEnd] : [];

    // ── Current totals (respects date filter) ──
    const [[totalRow]] = await db.query(
      `SELECT COUNT(*) AS cnt FROM orders WHERE 1=1 ${rangeClause}`,
      [...rangeParams]
    );
    const [[todayRow]] = await db.query('SELECT COUNT(*) AS cnt FROM orders WHERE created_at >= ?', [today]);
    const [[revenueRow]] = await db.query(
      `SELECT COALESCE(SUM(total), 0) AS total,
              COALESCE(AVG(total), 0) AS avg_val
       FROM orders WHERE ${validStatus} AND ${validPayment} ${rangeClause}`,
      [...rangeParams]
    );
    const [[pendingRow]] = await db.query("SELECT COUNT(*) AS cnt FROM orders WHERE status = 'pending'");
    const [[deliveredTodayRow]] = await db.query(
      "SELECT COUNT(*) AS cnt FROM orders WHERE status = 'delivered' AND created_at >= ?", [today]
    );

    // ── Comparison: last month revenue & AOV ──
    const [[lastMonthRow]] = await db.query(
      `SELECT COALESCE(SUM(total), 0) AS total,
              COALESCE(AVG(total), 0) AS avg_val
       FROM orders
       WHERE ${validStatus} AND ${validPayment}
         AND created_at >= ? AND created_at <= ?`,
      [lastMonthStart, lastMonthEnd]
    );

    // ── Comparison: yesterday orders ──
    const [[yesterdayRow]] = await db.query(
      'SELECT COUNT(*) AS cnt FROM orders WHERE created_at >= ? AND created_at < ?',
      [yesterday, today]
    );

    // ── Comparison: yesterday pending ──
    const [[yPendingRow]] = await db.query(
      "SELECT COUNT(*) AS cnt FROM orders WHERE status = 'pending' AND created_at < ?",
      [today]
    );

    // ── Comparison: last week revenue & orders ──
    const [[lastWeekRow]] = await db.query(
      `SELECT COALESCE(SUM(total), 0) AS revenue, COUNT(*) AS orders
       FROM orders
       WHERE ${validStatus} AND ${validPayment}
         AND created_at >= ? AND created_at < ?`,
      [new Date(oneWeekAgo.getTime() - 7 * 86400000), oneWeekAgo]
    );

    // ── Recent orders ──
    const [recentRows] = await db.query(
      `SELECT o.*, u.name AS user_name, u.email AS user_email
       FROM orders o LEFT JOIN users u ON o.user_id = u.id
       ORDER BY o.created_at DESC LIMIT 5`
    );

    return {
      totalOrders: totalRow.cnt,
      todayOrders: todayRow.cnt,
      totalRevenue: Number(revenueRow.total),
      avgOrderValue: Number(revenueRow.avg_val),
      pendingOrders: pendingRow.cnt,
      deliveredToday: deliveredTodayRow.cnt,

      // Comparison values
      lastMonthRevenue: Number(lastMonthRow.total),
      lastMonthAvgOrderValue: Number(lastMonthRow.avg_val),
      yesterdayOrders: yesterdayRow.cnt,
      yesterdayPendingOrders: yPendingRow.cnt,
      lastWeekRevenue: Number(lastWeekRow.revenue),
      lastWeekOrders: lastWeekRow.orders,

      recentOrders: recentRows.map(r => ({
        _id: r.id,
        orderId: r.order_id,
        customer: r.user_name || '—',
        total: Number(r.total),
        status: r.status,
        paymentMethod: r.payment_method || 'COD',
        createdAt: r.created_at,
      })),
    };
  }
}

module.exports = new OrderRepository();
