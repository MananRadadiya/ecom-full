/**
 * Order Cancellation & Refund Unit Tests
 *
 * Verifies the two-phase cancel-refund pattern:
 *   Phase 1: DB marks cancellation_pending + restock (atomic, inside tx)
 *   Phase 2: Razorpay refund (outside tx)
 *   Phase 3: DB marks cancelled + refunded (atomic, inside tx)
 *
 * Critical scenarios:
 *   - Refund gateway failure leaves order in `cancellation_pending` (admin-recoverable)
 *   - Unpaid order cancellation skips Razorpay entirely
 *   - Inventory is always restocked atomically in Phase 1
 */

process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.NODE_ENV = 'test';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.DB_HOST = 'localhost';
process.env.DB_PASSWORD = '';
process.env.COOKIE_SECURE = 'false';
process.env.CORS_ORIGINS = 'http://localhost:3000';
process.env.FRONTEND_URL = 'http://localhost:3000';
process.env.ADMIN_URL = 'http://localhost:5173';
process.env.RAZORPAY_KEY_ID = 'rzp_test_key';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test';

// ─── Mock DB ──────────────────────────────────────────
const mockConn = {
  query: jest.fn().mockResolvedValue([{ affectedRows: 1 }]),
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn(),
};
const mockPool = {
  query: jest.fn().mockResolvedValue([[], []]),
  getConnection: jest.fn().mockResolvedValue(mockConn),
  end: jest.fn(),
  testConnection: jest.fn().mockResolvedValue(undefined),
};
jest.mock('../../../src/common/config/db.config', () => mockPool);

// ─── Mock email ───────────────────────────────────────
jest.mock('../../../src/common/services/email.service', () => ({
  sendOrderConfirmation: jest.fn(), sendOrderPacked: jest.fn(),
  sendOutForDelivery: jest.fn(), sendDelivered: jest.fn(),
  sendRefundProcessed: jest.fn(), sendRevertStatus: jest.fn(),
}));

// ─── Mock Razorpay npm package ────────────────────────
// order.service.js does: const Razorpay = require('razorpay')
// and creates: new Razorpay({ key_id, key_secret })
// We mock the constructor to return an object with payments.refund spy.
const mockRazorpayRefund = jest.fn();
jest.mock('razorpay', () => {
  return jest.fn().mockImplementation(() => ({
    payments: { refund: mockRazorpayRefund },
    orders: { create: jest.fn().mockResolvedValue({ id: 'order_mock' }) },
  }));
});

// ─── Mock Order Model ─────────────────────────────────
const mockOrderModel = {
  findById: jest.fn(),
  update: jest.fn().mockResolvedValue(undefined),
  addTimeline: jest.fn().mockResolvedValue(undefined),
};
jest.mock('../../../src/modules/order/models/order.model', () => mockOrderModel);

// ─── Mock Inventory Service ───────────────────────────
const mockInventoryService = {
  restockForOrder: jest.fn().mockResolvedValue(undefined),
};
jest.mock('../../../src/modules/inventory/services/inventory.service', () => mockInventoryService);

// ─── Mock other services order.service.js imports ────
jest.mock('../../../src/modules/cart/services/cart.service', () => ({}));
jest.mock('../../../src/modules/product/models/product.model', () => ({}));
jest.mock('../../../src/modules/user/models/user.model', () => ({}));
jest.mock('../../../src/modules/settings/services/settings.service', () => ({ getSettings: jest.fn() }));
jest.mock('../../../src/modules/offer/services/offer.service', () => ({}));

const orderService = require('../../../src/modules/order/services/order.service');
const ApiError = require('../../../src/common/utils/ApiError');

// Helper: build a mock order (use camelCase fields that order.service.js reads via camelCase accessors)
function buildOrder(overrides = {}) {
  return {
    id: 1,
    orderId: 'GH-TEST-001',    // camelCase — order.service.js reads order.orderId
    order_id: 'GH-TEST-001',   // snake_case — for DB query compatibility
    user_id: 42,
    total: 500,
    status: 'confirmed',
    paymentStatus: 'paid',
    payment_status: 'paid',
    razorpayPaymentId: 'pay_test_001',
    razorpay_payment_id: 'pay_test_001',
    items: [{ product_id: 1, variant_id: null, quantity: 2 }],
    user: { email: 'user@test.com' },
    ...overrides,
  };
}

describe('Order Cancellation & Refund (Two-Phase Pattern)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockConn.query.mockResolvedValue([{ affectedRows: 1 }]);
    mockConn.commit.mockResolvedValue(undefined);
    mockConn.rollback.mockResolvedValue(undefined);
  });

  // ─── Unpaid order (no refund path) ────────────────────────────────────
  describe('Unpaid order cancellation', () => {
    it('should cancel unpaid order without calling Razorpay', async () => {
      const order = buildOrder({ paymentStatus: 'pending', payment_status: 'pending', razorpayPaymentId: null });
      mockOrderModel.findById.mockResolvedValue(order);

      await orderService.cancelOrder(1, 42, 'Changed mind');

      expect(mockRazorpayRefund).not.toHaveBeenCalled();
      expect(mockInventoryService.restockForOrder).toHaveBeenCalledTimes(1);
      expect(mockConn.commit).toHaveBeenCalled();
    });

    it('should skip Phase 1 pending mark for unpaid orders', async () => {
      const order = buildOrder({ paymentStatus: 'pending', payment_status: 'pending', razorpayPaymentId: null });
      mockOrderModel.findById.mockResolvedValue(order);

      await orderService.cancelOrder(1, 42, 'Test');

      // Should NOT add a cancellation_pending timeline entry
      const timelineCalls = mockOrderModel.addTimeline.mock.calls;
      const pendingEntry = timelineCalls.find(([, status]) => status === 'cancellation_pending');
      expect(pendingEntry).toBeUndefined();
    });
  });

  // ─── Paid order — successful refund ────────────────────────────────────
  describe('Paid order cancellation with successful refund', () => {
    it('should process all three phases correctly', async () => {
      const order = buildOrder();
      mockOrderModel.findById.mockResolvedValue(order);
      mockRazorpayRefund.mockResolvedValue({ id: 'rfnd_001' });

      await orderService.cancelOrder(1, 42, 'Test refund');

      // Phase 1: inventory restocked
      expect(mockInventoryService.restockForOrder).toHaveBeenCalledTimes(1);

      // Phase 2: Razorpay refund called with correct paise amount
      expect(mockRazorpayRefund).toHaveBeenCalledWith('pay_test_001', {
        amount: 50000, // 500 * 100
        notes: { orderId: 'GH-TEST-001' },
      });

      // Phase 3: final status update committed
      expect(mockConn.commit).toHaveBeenCalledTimes(2); // Phase 1 + Phase 3
    });

    it('should mark order as refunded in Phase 3 for paid orders', async () => {
      const order = buildOrder();
      mockOrderModel.findById.mockResolvedValue(order);
      mockRazorpayRefund.mockResolvedValue({ id: 'rfnd_002' });

      await orderService.cancelOrder(1, 42, 'Reason');

      const updateCalls = mockOrderModel.update.mock.calls;
      const finalUpdate = updateCalls[updateCalls.length - 1][1];
      expect(finalUpdate.status).toBe('cancelled');
      expect(finalUpdate.payment_status).toBe('refunded');
      expect(finalUpdate.refund_amount).toBe(500);
    });
  });

  // ─── Paid order — Razorpay refund FAILS ────────────────────────────────
  describe('Paid order — Razorpay refund failure', () => {
    it('should leave order in cancellation_pending when Razorpay fails', async () => {
      const order = buildOrder();
      mockOrderModel.findById.mockResolvedValue(order);
      // Override beforeEach mocks: clear the queue and set Razorpay to reject
      mockRazorpayRefund.mockReset();
      mockRazorpayRefund.mockRejectedValue(new Error('Gateway timeout'));

      await expect(orderService.cancelOrder(1, 42, 'Test')).rejects.toThrow(ApiError);

      // Phase 1 committed (inventory restocked, status=cancellation_pending)
      expect(mockConn.commit).toHaveBeenCalledTimes(1);

      // Phase 3 NOT committed (order stays in cancellation_pending for admin retry)
      const finalUpdate = mockOrderModel.update.mock.calls.find(
        ([, updates]) => updates.status === 'cancelled'
      );
      expect(finalUpdate).toBeUndefined();
    });

    it('should NOT rollback Phase 1 when Razorpay fails', async () => {
      const order = buildOrder();
      mockOrderModel.findById.mockResolvedValue(order);
      mockRazorpayRefund.mockRejectedValue(new Error('Card network error'));

      try {
        await orderService.cancelOrder(1, 42, 'Test');
      } catch (_) { /* expected */ }

      // Phase 1 was committed, so no rollback was called for it
      expect(mockConn.rollback).not.toHaveBeenCalled();
    });

    it('should throw a user-friendly error message when refund gateway fails', async () => {
      const order = buildOrder();
      mockOrderModel.findById.mockResolvedValue(order);
      mockRazorpayRefund.mockRejectedValue(new Error('Network error'));

      const err = await orderService.cancelOrder(1, 42, 'Test').catch(e => e);
      expect(err).toBeInstanceOf(ApiError);
      expect(err.message).toMatch(/pending.*team will process/i);
    });
  });

  // ─── Guard rails ───────────────────────────────────────────────────────
  describe('Guard rails', () => {
    it('should reject cancellation for out_for_delivery orders', async () => {
      mockOrderModel.findById.mockResolvedValue(buildOrder({ status: 'out_for_delivery' }));

      await expect(orderService.cancelOrder(1, 42, 'Late cancel'))
        .rejects.toThrow('Order cannot be cancelled at this stage');
    });

    it('should reject cancellation for delivered orders', async () => {
      mockOrderModel.findById.mockResolvedValue(buildOrder({ status: 'delivered' }));

      await expect(orderService.cancelOrder(1, 42, 'Mistake'))
        .rejects.toThrow('Order cannot be cancelled at this stage');
    });

    it('should prevent customer from cancelling another user\'s order', async () => {
      mockOrderModel.findById.mockResolvedValue(buildOrder({ user_id: 99 }));

      await expect(orderService.cancelOrder(1, 42, 'Test'))
        .rejects.toThrow('Order not found');
    });

    it('should throw if order does not exist', async () => {
      mockOrderModel.findById.mockResolvedValue(null);

      await expect(orderService.cancelOrder(999, 42, 'Test'))
        .rejects.toThrow('Order not found');
    });
  });
});
