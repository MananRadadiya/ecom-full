/**
 * Payment & Webhook API Integration Tests
 *
 * Tests webhook signature validation, payment.captured, payment.failed,
 * payment.authorized, currency mismatch, and amount mismatch.
 * Uses mocked DB — no real MySQL required.
 */
process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.NODE_ENV = 'test';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.DB_HOST = 'localhost';
process.env.DB_PORT = '3306';
process.env.DB_PASSWORD = '';
process.env.COOKIE_SECURE = 'false';
process.env.CORS_ORIGINS = 'http://localhost:3000,http://localhost:5173';
process.env.FRONTEND_URL = 'http://localhost:3000';
process.env.ADMIN_URL = 'http://localhost:5173';
process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test_secret_12345';

// Mock DB before app loads
const mockQuery = jest.fn().mockResolvedValue([[], []]);
const mockConn = {
  query: jest.fn().mockResolvedValue([{ affectedRows: 1 }]),
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn(),
};
jest.mock('../../src/common/config/db.config', () => {
  const pool = {
    query: mockQuery,
    getConnection: jest.fn().mockResolvedValue(mockConn),
    testConnection: jest.fn().mockResolvedValue(undefined),
    end: jest.fn().mockResolvedValue(undefined),
  };
  pool.testConnection = jest.fn().mockResolvedValue(undefined);
  return pool;
});

jest.mock('../../src/common/services/email.service', () => ({
  sendWelcome: jest.fn(), sendOTP: jest.fn(), sendOrderConfirmation: jest.fn(),
  sendOrderPacked: jest.fn(), sendOutForDelivery: jest.fn(), sendDelivered: jest.fn(),
  sendRefundProcessed: jest.fn(), sendRevertStatus: jest.fn(), sendPasswordResetSuccess: jest.fn(),
}));

const request = require('supertest');
const crypto = require('crypto');
const app = require('../../server');

const WEBHOOK_URL = '/api/v1/orders/webhook/razorpay';
const SECRET = process.env.RAZORPAY_WEBHOOK_SECRET;

function signPayload(body) {
  return crypto.createHmac('sha256', SECRET).update(body).digest('hex');
}

// Helper: create a mock order row
function mockOrder(overrides = {}) {
  return {
    id: 1, order_id: 'GH12345678', user_id: 1,
    total: 1000, mrp_total: 1200, subtotal: 1000,
    discount: 200, offer_discount: 0, delivery_charge: 0,
    coupon_code: null, coupon_discount: 0,
    status: 'pending', payment_status: 'pending',
    payment_method: 'online', razorpay_order_id: 'order_test123',
    razorpay_payment_id: null, razorpay_signature: null,
    paid_at: null, delivered_at: null, cancelled_at: null,
    cancellation_reason: null, cancelled_by: null,
    refund_amount: 0, expected_delivery_date: null,
    created_at: new Date(), updated_at: new Date(),
    ...overrides,
  };
}

describe('Payment & Webhook API', () => {
  beforeEach(() => {
    mockQuery.mockReset();
    mockConn.query.mockReset();
    mockConn.query.mockResolvedValue([{ affectedRows: 1 }]);
  });

  // ─── Signature Validation ───────────────────────────
  describe('Signature Validation', () => {
    it('should reject webhook with missing signature', async () => {
      const res = await request(app)
        .post(WEBHOOK_URL)
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ event: 'payment.captured' }));

      expect(res.status).toBe(400);
    });

    it('should reject webhook with invalid signature', async () => {
      const body = JSON.stringify({ event: 'payment.captured' });
      const res = await request(app)
        .post(WEBHOOK_URL)
        .set('x-razorpay-signature', 'deadbeef')
        .set('Content-Type', 'application/json')
        .send(body);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Invalid signature');
    });
  });

  // ─── payment.captured ──────────────────────────────
  describe('payment.captured', () => {
    it('should process valid payment capture', async () => {
      // Mock order lookup
      mockQuery.mockImplementation((sql, params) => {
        const q = typeof sql === 'string' ? sql : '';
        if (q.includes('razorpay_order_id') || q.includes('orders')) {
          return Promise.resolve([[mockOrder()]]);
        }
        return Promise.resolve([[], []]);
      });

      const payload = {
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              order_id: 'order_test123',
              id: 'pay_captured_001',
              amount: 100000, // 1000 * 100 paise
              currency: 'INR',
            },
          },
        },
      };
      const body = JSON.stringify(payload);

      const res = await request(app)
        .post(WEBHOOK_URL)
        .set('x-razorpay-signature', signPayload(body))
        .set('Content-Type', 'application/json')
        .send(body);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  // ─── Amount Mismatch ───────────────────────────────
  describe('Amount verification', () => {
    it('should reject payment with amount mismatch', async () => {
      mockQuery.mockImplementation((sql) => {
        const q = typeof sql === 'string' ? sql : '';
        if (q.includes('razorpay_order_id') || q.includes('orders')) {
          return Promise.resolve([[mockOrder({ total: 500 })]]);
        }
        return Promise.resolve([[], []]);
      });

      const payload = {
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              order_id: 'order_test123',
              id: 'pay_bad_amount',
              amount: 999999, // NOT 500 * 100 = 50000
              currency: 'INR',
            },
          },
        },
      };
      const body = JSON.stringify(payload);

      const res = await request(app)
        .post(WEBHOOK_URL)
        .set('x-razorpay-signature', signPayload(body))
        .set('Content-Type', 'application/json')
        .send(body);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Payment amount mismatch');
    });
  });

  // ─── Currency Mismatch ─────────────────────────────
  describe('Currency verification', () => {
    it('should reject payment with wrong currency', async () => {
      mockQuery.mockImplementation((sql) => {
        const q = typeof sql === 'string' ? sql : '';
        if (q.includes('razorpay_order_id') || q.includes('orders')) {
          return Promise.resolve([[mockOrder()]]);
        }
        return Promise.resolve([[], []]);
      });

      const payload = {
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              order_id: 'order_test123',
              id: 'pay_bad_currency',
              amount: 100000,
              currency: 'USD',
            },
          },
        },
      };
      const body = JSON.stringify(payload);

      const res = await request(app)
        .post(WEBHOOK_URL)
        .set('x-razorpay-signature', signPayload(body))
        .set('Content-Type', 'application/json')
        .send(body);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Payment currency mismatch');
    });
  });

  // ─── payment.failed ────────────────────────────────
  describe('payment.failed', () => {
    it('should update order status on payment failure', async () => {
      mockQuery.mockImplementation((sql) => {
        const q = typeof sql === 'string' ? sql : '';
        if (q.includes('razorpay_order_id') || q.includes('orders')) {
          return Promise.resolve([[mockOrder({ razorpay_order_id: 'order_fail' })]]);
        }
        if (q.includes('UPDATE')) return Promise.resolve([{ affectedRows: 1 }]);
        return Promise.resolve([[], []]);
      });

      const payload = {
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              order_id: 'order_fail',
              id: 'pay_failed_001',
              error_description: 'Card declined',
              error_reason: 'insufficient_funds',
            },
          },
        },
      };
      const body = JSON.stringify(payload);

      const res = await request(app)
        .post(WEBHOOK_URL)
        .set('x-razorpay-signature', signPayload(body))
        .set('Content-Type', 'application/json')
        .send(body);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  // ─── payment.authorized ────────────────────────────
  describe('payment.authorized', () => {
    it('should store payment ID on authorization', async () => {
      mockQuery.mockImplementation((sql) => {
        const q = typeof sql === 'string' ? sql : '';
        if (q.includes('razorpay_order_id') || q.includes('orders')) {
          return Promise.resolve([[mockOrder()]]);
        }
        if (q.includes('UPDATE')) return Promise.resolve([{ affectedRows: 1 }]);
        return Promise.resolve([[], []]);
      });

      const payload = {
        event: 'payment.authorized',
        payload: {
          payment: {
            entity: {
              order_id: 'order_test123',
              id: 'pay_auth_001',
              amount: 100000,
              currency: 'INR',
            },
          },
        },
      };
      const body = JSON.stringify(payload);

      const res = await request(app)
        .post(WEBHOOK_URL)
        .set('x-razorpay-signature', signPayload(body))
        .set('Content-Type', 'application/json')
        .send(body);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  // ─── refund.processed ──────────────────────────────
  describe('refund.processed', () => {
    it('should acknowledge refund webhook', async () => {
      const payload = {
        event: 'refund.processed',
        payload: {
          refund: {
            entity: {
              payment_id: 'pay_captured_001',
              id: 'rfnd_001',
              amount: 100000,
            },
          },
        },
      };
      const body = JSON.stringify(payload);

      const res = await request(app)
        .post(WEBHOOK_URL)
        .set('x-razorpay-signature', signPayload(body))
        .set('Content-Type', 'application/json')
        .send(body);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });
});
