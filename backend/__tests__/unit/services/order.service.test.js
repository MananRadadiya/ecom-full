/**
 * Unit tests for OrderService.
 */

process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.NODE_ENV = 'test';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.COOKIE_SECURE = 'false';
process.env.RAZORPAY_KEY_ID = 'rzp_test_xxx';
process.env.RAZORPAY_KEY_SECRET = 'test_razorpay_secret_12345';

const mockPoolQuery = jest.fn();
const mockConnection = {
  query: jest.fn(),
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn(),
};
jest.mock('../../../src/common/config/db.config', () => ({
  query: mockPoolQuery,
  getConnection: jest.fn().mockResolvedValue(mockConnection),
  testConnection: jest.fn(),
}));

// Mock order model
const mockOrderModel = {
  create: jest.fn(),
  findById: jest.fn(),
  findByIdForUser: jest.fn(),
  findByOrderId: jest.fn(),
  findByRazorpayOrderId: jest.fn(),
  findByRazorpayPaymentId: jest.fn(),
  findByUser: jest.fn(),
  findAll: jest.fn(),
  update: jest.fn(),
  addTimeline: jest.fn(),
  countByStatus: jest.fn(),
  getStats: jest.fn(),
};
jest.mock('../../../src/modules/order/models/order.model', () => mockOrderModel);

// Mock cart service
const mockCartService = {
  getCart: jest.fn(),
  clearCart: jest.fn().mockResolvedValue({ message: 'Cart cleared' }),
};
jest.mock('../../../src/modules/cart/services/cart.service', () => mockCartService);

// Mock product repository
jest.mock('../../../src/modules/product/models/product.model', () => ({
  findById: jest.fn(),
}));

// Mock user repository
jest.mock('../../../src/modules/user/models/user.model', () => ({
  findById: jest.fn(),
}));

// Mock settings service
jest.mock('../../../src/modules/settings/services/settings.service', () => ({
  getSettings: jest.fn().mockResolvedValue({
    freeDeliveryThreshold: 500,
    deliveryCharge: 40,
    minOrderAmount: 100,
  }),
  getActiveSlotById: jest.fn().mockResolvedValue(null),
}));

// Mock inventory service
jest.mock('../../../src/modules/inventory/services/inventory.service', () => ({
  deductForOrder: jest.fn().mockResolvedValue(undefined),
  restockForOrder: jest.fn().mockResolvedValue(undefined),
}));

// Mock offer service
jest.mock('../../../src/modules/offer/services/offer.service', () => ({}));

// Mock email service
jest.mock('../../../src/common/services/email.service', () => ({
  sendOrderConfirmation: jest.fn().mockResolvedValue(undefined),
  sendOrderPacked: jest.fn().mockResolvedValue(undefined),
  sendOutForDelivery: jest.fn().mockResolvedValue(undefined),
  sendDelivered: jest.fn().mockResolvedValue(undefined),
  sendRefundProcessed: jest.fn().mockResolvedValue(undefined),
  sendRevertStatus: jest.fn().mockResolvedValue(undefined),
}));

// Mock Razorpay
jest.mock('razorpay', () => {
  return jest.fn().mockImplementation(() => ({
    orders: {
      create: jest.fn().mockResolvedValue({
        id: 'order_rp_123',
        amount: 10000,
        currency: 'INR',
      }),
    },
  }));
});

const OrderService = require('../../../src/modules/order/services/order.service');
const ApiError = require('../../../src/common/utils/ApiError');
const crypto = require('crypto');

describe('OrderService', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  // ─── createOrder ──────────────────────────────────────
  describe('createOrder', () => {
    const mockCartData = {
      items: [
        {
          productId: 10, name: 'Apple', image: 'apple.jpg',
          quantity: 2, price: 50, mrp: 60, variantId: null,
        },
      ],
      summary: {
        baseSubtotal: 100, mrpTotal: 120, productDiscount: 20,
        offerDiscount: 0, couponDiscount: 0, delivery: 40,
        finalTotal: 140, couponCode: null,
        appliedOffer: null, appliedCoupon: null,
      },
    };

    it('should throw 400 when address not found', async () => {
      mockPoolQuery.mockResolvedValueOnce([[]]);  // No address found

      await expect(
        OrderService.createOrder(1, { addressId: 999, paymentMethod: 'cod' })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('should throw 400 when cart is empty', async () => {
      mockPoolQuery
        .mockResolvedValueOnce([[{ id: 1, name: 'Home', address_line1: '123 St' }]]) // address
        .mockResolvedValueOnce([[{ email: 'test@example.com' }]]); // user email

      mockCartService.getCart.mockResolvedValue({ items: [], summary: {} });

      await expect(
        OrderService.createOrder(1, { addressId: 1, paymentMethod: 'cod' })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('should throw 400 when expected total differs (flash sale protection)', async () => {
      mockPoolQuery
        .mockResolvedValueOnce([[{ id: 1, name: 'Home', address_line1: '123 St' }]])
        .mockResolvedValueOnce([[{ email: 'test@example.com' }]]);

      const productRepo = require('../../../src/modules/product/models/product.model');
      productRepo.findById.mockResolvedValue({
        id: 10, is_active: true, stock: 100, track_inventory: true, has_variants: false,
      });

      mockCartService.getCart.mockResolvedValue(mockCartData);

      await expect(
        OrderService.createOrder(1, {
          addressId: 1, paymentMethod: 'cod', expectedTotal: 999, // way off
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  // ─── createRazorpayOrder ──────────────────────────────
  describe('createRazorpayOrder', () => {
    it('should throw 404 when order not found', async () => {
      mockOrderModel.findByIdForUser.mockResolvedValue(null);

      await expect(
        OrderService.createRazorpayOrder(999, 1)
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('should throw 400 when order already paid', async () => {
      mockOrderModel.findByIdForUser.mockResolvedValue({
        id: 1, paymentStatus: 'paid', total: 100,
      });

      await expect(
        OrderService.createRazorpayOrder(1, 1)
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('should throw 400 when order is cancelled', async () => {
      mockOrderModel.findByIdForUser.mockResolvedValue({
        id: 1, paymentStatus: 'pending', status: 'cancelled', total: 100,
      });

      await expect(
        OrderService.createRazorpayOrder(1, 1)
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('should reuse existing razorpay order if already created', async () => {
      mockOrderModel.findByIdForUser.mockResolvedValue({
        id: 1, paymentStatus: 'pending', status: 'pending', total: 100,
        razorpayOrderId: 'order_existing_123',
      });

      const result = await OrderService.createRazorpayOrder(1, 1);

      expect(result.razorpayOrderId).toBe('order_existing_123');
    });
  });

  // ─── verifyPayment ────────────────────────────────────
  describe('verifyPayment', () => {
    it('should throw 400 for invalid signature', async () => {
      await expect(
        OrderService.verifyPayment({
          orderId: 1,
          razorpayOrderId: 'order_123',
          razorpayPaymentId: 'pay_123',
          razorpaySignature: 'invalid_signature_hex',
        }, 1)
      ).rejects.toThrow();
    });

    it('should throw 404 when order not found after signature verification', async () => {
      // Create valid signature
      const razorpayOrderId = 'order_123';
      const razorpayPaymentId = 'pay_123';
      const signature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');

      mockOrderModel.findByIdForUser.mockResolvedValue(null);

      await expect(
        OrderService.verifyPayment({
          orderId: 1, razorpayOrderId, razorpayPaymentId, razorpaySignature: signature,
        }, 1)
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('should handle duplicate payment gracefully (idempotency)', async () => {
      const razorpayOrderId = 'order_123';
      const razorpayPaymentId = 'pay_123';
      const signature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');

      const existingOrder = {
        id: 1, paymentStatus: 'paid', razorpayOrderId, razorpayPaymentId,
        status: 'confirmed', total: 100,
      };
      mockOrderModel.findByIdForUser.mockResolvedValue(existingOrder);

      const result = await OrderService.verifyPayment({
        orderId: 1, razorpayOrderId, razorpayPaymentId, razorpaySignature: signature,
      }, 1);

      // Should return the existing order without error (idempotent)
      expect(result).toEqual(existingOrder);
    });

    it('should reject duplicate razorpay payment ID across orders', async () => {
      const razorpayOrderId = 'order_123';
      const razorpayPaymentId = 'pay_123';
      const signature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');

      mockOrderModel.findByIdForUser.mockResolvedValue({
        id: 1, paymentStatus: 'pending', razorpayOrderId,
        status: 'pending', total: 100,
      });
      mockOrderModel.findByRazorpayPaymentId.mockResolvedValue({ id: 2 }); // already used

      await expect(
        OrderService.verifyPayment({
          orderId: 1, razorpayOrderId, razorpayPaymentId, razorpaySignature: signature,
        }, 1)
      ).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  // ─── cancelOrder ──────────────────────────────────────
  describe('cancelOrder', () => {
    it('should throw 404 when order not found', async () => {
      mockOrderModel.findById.mockResolvedValue(null);

      await expect(
        OrderService.cancelOrder(999, 1, 'Changed mind')
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('should throw 400 for non-cancellable order status', async () => {
      mockOrderModel.findById.mockResolvedValue({
        id: 1, user_id: 1, status: 'delivered',
      });

      await expect(
        OrderService.cancelOrder(1, 1, 'Too late')
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('should cancel a pending order successfully', async () => {
      const order = { id: 1, user_id: 1, status: 'pending', paymentStatus: 'pending', total: 100 };
      mockOrderModel.findById
        .mockResolvedValueOnce(order)   // first call: check
        .mockResolvedValueOnce({ ...order, status: 'cancelled' }); // after update
      mockOrderModel.update.mockResolvedValue(undefined);
      mockOrderModel.addTimeline.mockResolvedValue(undefined);

      const result = await OrderService.cancelOrder(1, 1, 'Changed mind');
      expect(result.status).toBe('cancelled');
    });

    it('should trigger refund amount when cancelling a paid order', async () => {
      const order = { id: 1, user_id: 1, status: 'confirmed', paymentStatus: 'paid', total: 250 };
      mockOrderModel.findById
        .mockResolvedValueOnce(order)
        .mockResolvedValueOnce({ ...order, status: 'cancelled', refund_amount: 250, paymentStatus: 'refunded' });
      mockOrderModel.update.mockResolvedValue(undefined);
      mockOrderModel.addTimeline.mockResolvedValue(undefined);

      const result = await OrderService.cancelOrder(1, 1, 'Wrong address');

      expect(mockOrderModel.update).toHaveBeenCalledWith(1, expect.objectContaining({
        status: 'cancelled',
        refund_amount: 250,
        payment_status: 'refunded',
      }));
    });
  });

  // ─── updateStatus ─────────────────────────────────────
  describe('updateStatus', () => {
    it('should throw 404 when order not found', async () => {
      mockOrderModel.findById.mockResolvedValue(null);

      await expect(
        OrderService.updateStatus(999, 'confirmed')
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('should return unchanged order if already at target status', async () => {
      const order = { id: 1, status: 'confirmed' };
      mockOrderModel.findById.mockResolvedValue(order);

      const result = await OrderService.updateStatus(1, 'confirmed');
      expect(result).toEqual(order);
    });

    it('should update order status and add timeline', async () => {
      mockOrderModel.findById
        .mockResolvedValueOnce({ id: 1, status: 'confirmed', user: { email: 'test@example.com' } })
        .mockResolvedValueOnce({ id: 1, status: 'packed', user: { email: 'test@example.com' } });
      mockOrderModel.update.mockResolvedValue(undefined);
      mockOrderModel.addTimeline.mockResolvedValue(undefined);

      const result = await OrderService.updateStatus(1, 'packed', 100, 'Ready to ship');

      expect(mockOrderModel.update).toHaveBeenCalledWith(1, { status: 'packed' });
      expect(mockOrderModel.addTimeline).toHaveBeenCalledWith(1, 'packed', 'Ready to ship', 100);
    });
  });

  // ─── Transaction Rollback ─────────────────────────────
  describe('transaction safety', () => {
    it('createOrder should rollback transaction on error', async () => {
      mockPoolQuery
        .mockResolvedValueOnce([[{ id: 1, name: 'Home', address_line1: '123 St' }]])
        .mockResolvedValueOnce([[{ email: 'test@example.com' }]]);

      const productRepo = require('../../../src/modules/product/models/product.model');
      productRepo.findById.mockResolvedValue({
        id: 10, is_active: true, stock: 100, track_inventory: true, has_variants: false,
      });

      mockCartService.getCart.mockResolvedValue({
        items: [{ productId: 10, name: 'Apple', quantity: 1, price: 50, mrp: 60 }],
        summary: {
          baseSubtotal: 200, mrpTotal: 200, productDiscount: 0,
          offerDiscount: 0, couponDiscount: 0, delivery: 0,
          finalTotal: 200, couponCode: null,
          appliedOffer: null, appliedCoupon: null,
        },
      });

      // Make create throw inside the transaction
      mockOrderModel.create.mockRejectedValue(new Error('DB write failed'));

      await expect(
        OrderService.createOrder(1, { addressId: 1, paymentMethod: 'cod' })
      ).rejects.toThrow('DB write failed');

      expect(mockConnection.rollback).toHaveBeenCalled();
      expect(mockConnection.release).toHaveBeenCalled();
    });
  });
});
