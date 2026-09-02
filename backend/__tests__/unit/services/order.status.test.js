/**
 * Unit tests for Order Status Transitions
 *
 * Validates the state machine: which status changes are allowed and which
 * are rejected. Tests the transition logic inside order.service.js by
 * mocking the model and all dependencies.
 *
 * Valid transitions (from order.service.js):
 *   pending    → confirmed
 *   confirmed  → packed
 *   packed     → outForDelivery
 *   outForDelivery → delivered
 *   pending/confirmed/packed → cancelled
 *   delivered  → returned
 */

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.COOKIE_SECURE = 'false';
process.env.RAZORPAY_KEY_ID = 'rzp_test_key';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret';

jest.mock('../../../src/common/config/db.config', () => ({
  query: jest.fn(),
  getConnection: jest.fn(),
  testConnection: jest.fn(),
}));

// ── Mock all external dependencies ─────────────────────────────────────────

const mockOrderModel = {
  findById:         jest.fn(),
  create:           jest.fn(),
  update:           jest.fn(),
  addTimeline:      jest.fn(),
  findByUser:       jest.fn(),
  findAll:          jest.fn(),
  findByOrderId:    jest.fn(),
  findByIdForUser:  jest.fn(),
  countByStatus:    jest.fn(),
  getStats:         jest.fn(),
  findByRazorpayPaymentId: jest.fn(),
  findByRazorpayOrderId: jest.fn(),
};
jest.mock('../../../src/modules/order/models/order.model', () => mockOrderModel);

jest.mock('../../../src/modules/inventory/services/inventory.service', () => ({
  deductForOrder:   jest.fn().mockResolvedValue(undefined),
  restockForOrder:  jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../../src/modules/promotion/services/promotion.engine', () => ({
  evaluateCart: jest.fn().mockResolvedValue({
    mrpTotal: 200, baseSubtotal: 200, productDiscount: 0,
    offerDiscount: 0, couponDiscount: 0, isFreeDelivery: false,
    appliedOffer: null, appliedCoupon: null, availableOffers: [],
  }),
}));

jest.mock('../../../src/modules/cart/models/cart.model', () => ({
  getOrCreateCart:  jest.fn(),
  getItems:         jest.fn(),
  clearActiveItems: jest.fn(),
  clearCoupon:      jest.fn(),
}));

jest.mock('../../../src/modules/settings/services/settings.service', () => ({
  getSettings: jest.fn().mockResolvedValue({ freeDeliveryThreshold: 500, deliveryCharge: 40 }),
}));

jest.mock('../../../src/modules/audit/services/audit.service', () => ({
  record: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../../src/common/services/email.service', () => ({
  sendOrderConfirmation: jest.fn(),
  sendOrderPacked:       jest.fn(),
  sendOutForDelivery:    jest.fn(),
  sendDelivered:         jest.fn(),
  sendRefundProcessed:   jest.fn(),
  sendRevertStatus:      jest.fn(),
}));

jest.mock('razorpay', () => {
  return jest.fn().mockImplementation(() => ({
    payments: { refund: jest.fn().mockResolvedValue({ id: 'rfnd_test' }) },
  }));
});

const orderService = require('../../../src/modules/order/services/order.service');

// ─── Order factory ────────────────────────────────────────────────────────

function makeOrder(overrides = {}) {
  return {
    id: 1,
    _id: 1,
    orderId: 'GH-TEST-001',
    userId: 1,
    status: 'pending',
    paymentStatus: 'pending',
    paymentMethod: 'cod',
    total: 200,
    items: [{ product_id: 1, variant_id: null, quantity: 2, price: 100, mrp: 100 }],
    timeline: [],
    razorpayPaymentId: null,
    refundAmount: 0,
    ...overrides,
  };
}

// ─── Admin actor ──────────────────────────────────────────────────────────

const ACTOR = { id: 100, name: 'Admin', role: 'admin' };

// ───────────────────────────────────────────────────────────────────────────

describe('Order Status Transitions', () => {
  afterEach(() => jest.clearAllMocks());

  // ─── Valid transitions ────────────────────────────────────────────────

  describe('valid transitions', () => {
    const validSequence = [
      { from: 'pending',       to: 'confirmed'      },
      { from: 'confirmed',     to: 'packed'          },
      { from: 'packed',        to: 'outForDelivery'  },
      { from: 'outForDelivery',to: 'delivered'       },
    ];

    validSequence.forEach(({ from, to }) => {
      it(`should allow transition from ${from} → ${to}`, async () => {
        const order = makeOrder({ status: from });

        // findById is called once at start, then again to return updated order
        mockOrderModel.findById
          .mockResolvedValueOnce(order)
          .mockResolvedValueOnce({ ...order, status: to });
        mockOrderModel.update.mockResolvedValue(undefined);
        mockOrderModel.addTimeline.mockResolvedValue(undefined);

        const result = await orderService.updateStatus(order.id, to, ACTOR, 'Test note');
        expect(result.status).toBe(to);
      });
    });

    it('should allow pending → cancelled', async () => {
      const order = makeOrder({ status: 'pending', paymentStatus: 'pending' });

      mockOrderModel.findById
        .mockResolvedValueOnce(order)
        .mockResolvedValueOnce({ ...order, status: 'cancelled' });
      mockOrderModel.update.mockResolvedValue(undefined);
      mockOrderModel.addTimeline.mockResolvedValue(undefined);

      const result = await orderService.updateStatus(order.id, 'cancelled', ACTOR, 'Out of stock');
      expect(result.status).toBe('cancelled');
    });

    it('should allow confirmed → cancelled', async () => {
      const order = makeOrder({ status: 'confirmed', paymentStatus: 'pending' });

      mockOrderModel.findById
        .mockResolvedValueOnce(order)
        .mockResolvedValueOnce({ ...order, status: 'cancelled' });
      mockOrderModel.update.mockResolvedValue(undefined);
      mockOrderModel.addTimeline.mockResolvedValue(undefined);

      const result = await orderService.updateStatus(order.id, 'cancelled', ACTOR, 'Customer request');
      expect(result.status).toBe('cancelled');
    });

    it('should allow delivered → returned', async () => {
      const order = makeOrder({ status: 'delivered' });

      mockOrderModel.findById
        .mockResolvedValueOnce(order)
        .mockResolvedValueOnce({ ...order, status: 'returned' });
      mockOrderModel.update.mockResolvedValue(undefined);
      mockOrderModel.addTimeline.mockResolvedValue(undefined);

      const result = await orderService.updateStatus(order.id, 'returned', ACTOR, 'Return requested');
      expect(result.status).toBe('returned');
    });
  });

  // ─── Invalid transitions ─────────────────────────────────────────────

  describe('invalid transitions', () => {
    const invalidTransitions = [
      { from: 'pending',        to: 'packed'          },
      { from: 'pending',        to: 'delivered'       },
      { from: 'pending',        to: 'outForDelivery'  },
      { from: 'confirmed',      to: 'outForDelivery'  },
      { from: 'confirmed',      to: 'delivered'       },
      { from: 'packed',         to: 'delivered'       },
      { from: 'delivered',      to: 'cancelled'       },
      { from: 'delivered',      to: 'confirmed'       },
      { from: 'cancelled',      to: 'confirmed'       },
      { from: 'cancelled',      to: 'pending'         },
      { from: 'returned',       to: 'delivered'       },
    ];

    invalidTransitions.forEach(({ from, to }) => {
      it(`should reject transition from ${from} → ${to}`, async () => {
        const order = makeOrder({ status: from });
        mockOrderModel.findById.mockResolvedValue(order);

        await expect(
          orderService.updateStatus(order.id, to, ACTOR, 'Test')
        ).rejects.toMatchObject({ statusCode: 400 });
      });
    });
  });

  // ─── Non-existent order ───────────────────────────────────────────────

  it('should throw 404 when order does not exist', async () => {
    mockOrderModel.findById.mockResolvedValue(null);

    await expect(
      orderService.updateStatus(9999, 'confirmed', ACTOR, 'Test')
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  // ─── Transition to same status returns order, not error ──────────────

  it('should return order unchanged when transitioning to the same status', async () => {
    const order = makeOrder({ status: 'confirmed' });
    mockOrderModel.findById.mockResolvedValue(order);

    // Should resolve (not reject) — the service returns early
    const result = await orderService.updateStatus(order.id, 'confirmed', ACTOR, 'Same status');
    expect(result.status).toBe('confirmed');
    // update() and addTimeline() should NOT be called
    expect(mockOrderModel.update).not.toHaveBeenCalled();
    expect(mockOrderModel.addTimeline).not.toHaveBeenCalled();
  });

  // ─── Cancellation with paid order triggers restock ────────────────────

  it('should call restockForOrder when cancelOrder is invoked', async () => {
    const inventoryService = require('../../../src/modules/inventory/services/inventory.service');
    const order = makeOrder({ status: 'confirmed', paymentStatus: 'pending', userId: 1, user_id: 1 });

    // cancelOrder calls findById twice (once to get order, once to return result)
    mockOrderModel.findById
      .mockResolvedValueOnce(order)
      .mockResolvedValueOnce({ ...order, status: 'cancelled' });
    mockOrderModel.update.mockResolvedValue(undefined);
    mockOrderModel.addTimeline.mockResolvedValue(undefined);

    await orderService.cancelOrder(order.id, 1, 'Customer request', false);

    // restockForOrder should be called with the full order object
    expect(inventoryService.restockForOrder).toHaveBeenCalledWith(
      expect.objectContaining({ id: order.id }),
      'Order cancelled',
      null
    );
  });
});
