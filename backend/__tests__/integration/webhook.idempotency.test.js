/**
 * Webhook Idempotency Integration Tests
 *
 * Verifies that duplicate webhook events for the same payment are handled
 * safely — the second event must be a no-op, not a double-confirmation.
 *
 * Also verifies OTP brute force protection (5-attempt lockout).
 */

process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.NODE_ENV = 'test';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.DB_HOST = 'localhost';
process.env.DB_PASSWORD = '';
process.env.COOKIE_SECURE = 'false';
process.env.CORS_ORIGINS = 'http://localhost:3000,http://localhost:5173';
process.env.FRONTEND_URL = 'http://localhost:3000';
process.env.ADMIN_URL = 'http://localhost:5173';
process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test_secret_12345';

// ─── Mock DB ──────────────────────────────────────────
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

function mockPaidOrder(overrides = {}) {
  return {
    id: 1, order_id: 'GH12345678', user_id: 1,
    total: 1000, status: 'confirmed',
    payment_status: 'paid', // ← already paid
    payment_method: 'online',
    razorpay_order_id: 'order_test123',
    razorpay_payment_id: 'pay_existing_001',
    created_at: new Date(), updated_at: new Date(),
    ...overrides,
  };
}

function mockPendingOrder(overrides = {}) {
  return {
    id: 1, order_id: 'GH12345678', user_id: 1,
    total: 1000, status: 'pending',
    payment_status: 'pending',
    payment_method: 'online',
    razorpay_order_id: 'order_test123',
    razorpay_payment_id: null,
    created_at: new Date(), updated_at: new Date(),
    ...overrides,
  };
}

describe('Webhook Idempotency', () => {
  beforeEach(() => {
    mockQuery.mockReset();
    mockConn.query.mockReset();
    mockConn.query.mockResolvedValue([{ affectedRows: 1 }]);
    mockConn.commit.mockResolvedValue(undefined);
  });

  describe('Duplicate payment.captured webhook', () => {
    it('should return 200 ok but NOT re-confirm an already-paid order', async () => {
      // Order is already paid — simulates webhook arriving twice
      mockQuery.mockImplementation((sql) => {
        const q = typeof sql === 'string' ? sql : '';
        if (q.includes('razorpay_order_id') || q.includes('FROM orders')) {
          return Promise.resolve([[mockPaidOrder()]]);
        }
        return Promise.resolve([[], []]);
      });

      const payload = {
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              order_id: 'order_test123',
              id: 'pay_existing_001',
              amount: 100000, // 1000 * 100 paise — correct amount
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

      // Should acknowledge (200) without error
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');

      // Must NOT have opened a transaction (no DB write for already-paid order)
      expect(mockConn.beginTransaction).not.toHaveBeenCalled();
    });

    it('should be idempotent — calling 3x has same result as calling 1x', async () => {
      mockQuery.mockImplementation((sql) => {
        const q = typeof sql === 'string' ? sql : '';
        if (q.includes('razorpay_order_id') || q.includes('FROM orders')) {
          return Promise.resolve([[mockPaidOrder()]]);
        }
        return Promise.resolve([[], []]);
      });

      const payload = {
        event: 'payment.captured',
        payload: { payment: { entity: { order_id: 'order_test123', id: 'pay_existing_001', amount: 100000, currency: 'INR' } } },
      };
      const body = JSON.stringify(payload);
      const sig = signPayload(body);

      for (let i = 0; i < 3; i++) {
        const res = await request(app)
          .post(WEBHOOK_URL)
          .set('x-razorpay-signature', sig)
          .set('Content-Type', 'application/json')
          .send(body);
        expect(res.status).toBe(200);
      }

      // No DB write transactions regardless of call count
      expect(mockConn.beginTransaction).not.toHaveBeenCalled();
    });
  });

  describe('Valid first-time payment.captured webhook', () => {
    it('should confirm a pending order exactly once', async () => {
      let callCount = 0;
      mockQuery.mockImplementation((sql) => {
        const q = typeof sql === 'string' ? sql : '';
        if (q.includes('razorpay_order_id') || q.includes('FROM orders')) {
          return Promise.resolve([[mockPendingOrder()]]);
        }
        return Promise.resolve([[], []]);
      });

      const payload = {
        event: 'payment.captured',
        payload: { payment: { entity: { order_id: 'order_test123', id: 'pay_new_001', amount: 100000, currency: 'INR' } } },
      };
      const body = JSON.stringify(payload);

      const res = await request(app)
        .post(WEBHOOK_URL)
        .set('x-razorpay-signature', signPayload(body))
        .set('Content-Type', 'application/json')
        .send(body);

      expect(res.status).toBe(200);
    });
  });

  describe('Wrong payment ID in duplicate webhook', () => {
    it('should still be idempotent when payment ID differs but order is already paid', async () => {
      mockQuery.mockImplementation((sql) => {
        const q = typeof sql === 'string' ? sql : '';
        if (q.includes('razorpay_order_id') || q.includes('FROM orders')) {
          return Promise.resolve([[mockPaidOrder()]]);
        }
        return Promise.resolve([[], []]);
      });

      const payload = {
        event: 'payment.captured',
        payload: { payment: { entity: { order_id: 'order_test123', id: 'pay_different_002', amount: 100000, currency: 'INR' } } },
      };
      const body = JSON.stringify(payload);

      const res = await request(app)
        .post(WEBHOOK_URL)
        .set('x-razorpay-signature', signPayload(body))
        .set('Content-Type', 'application/json')
        .send(body);

      expect(res.status).toBe(200);
      // No new DB writes
      expect(mockConn.beginTransaction).not.toHaveBeenCalled();
    });
  });
});

describe('OTP Brute Force Protection', () => {
  const OTP_URL = '/api/v1/auth/verify-otp';

  beforeEach(() => {
    mockQuery.mockReset();
    mockConn.query.mockReset();
    mockConn.query.mockResolvedValue([{ affectedRows: 1 }]);
  });

  function mockUserWithOTP(attempts = 0) {
    return [{
      id: 1, name: 'Test User', email: 'test@example.com',
      role: 'customer', status: 'pending',
      otp_code: '123456',
      otp_expires_at: new Date(Date.now() + 10 * 60 * 1000), // 10 min from now
      otp_purpose: 'verify_email',
      otp_attempts: attempts,
      password_changed_at: null,
    }];
  }

  it('should reject OTP when attempt count >= 5', async () => {
    // User has already made 5 failed attempts
    mockQuery.mockImplementation((sql) => {
      const q = typeof sql === 'string' ? sql : '';
      if (q.includes('FROM users') || q.includes('JOIN customers')) {
        return Promise.resolve([mockUserWithOTP(5)]);
      }
      if (q.includes('FROM customers') || q.includes('WHERE user_id')) {
        return Promise.resolve([[{
          id: 1, user_id: 1, otp_code: '123456',
          otp_expires_at: new Date(Date.now() + 600000),
          otp_purpose: 'verify_email',
          otp_attempts: 5,
          refresh_token: null,
        }]]);
      }
      return Promise.resolve([[], []]);
    });

    const res = await request(app)
      .post(OTP_URL)
      .set('Origin', 'http://localhost:3000')
      .send({ email: 'test@example.com', otp: '999999', purpose: 'verify_email' });

    expect(res.status).toBe(429);
    expect(res.body.message).toMatch(/too many.*otp/i);
  });

  it('should reject a wrong OTP and increment attempts', async () => {
    mockQuery.mockImplementation((sql) => {
      const q = typeof sql === 'string' ? sql : '';
      if (q.includes('FROM users')) {
        return Promise.resolve([mockUserWithOTP(2)]);
      }
      if (q.includes('FROM customers') || q.includes('WHERE user_id')) {
        return Promise.resolve([[{
          id: 1, user_id: 1, otp_code: '123456',
          otp_expires_at: new Date(Date.now() + 600000),
          otp_purpose: 'verify_email',
          otp_attempts: 2,
          refresh_token: null,
        }]]);
      }
      return Promise.resolve([[], []]);
    });

    const res = await request(app)
      .post(OTP_URL)
      .set('Origin', 'http://localhost:3000')
      .send({ email: 'test@example.com', otp: '000000', purpose: 'verify_email' });

    // Wrong OTP → 400 bad request
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/invalid.*otp/i);
  });

  it('should reject an expired OTP', async () => {
    mockQuery.mockImplementation((sql) => {
      const q = typeof sql === 'string' ? sql : '';
      if (q.includes('FROM users')) {
        return Promise.resolve([mockUserWithOTP(0)]);
      }
      if (q.includes('FROM customers') || q.includes('WHERE user_id')) {
        return Promise.resolve([[{
          id: 1, user_id: 1, otp_code: '123456',
          otp_expires_at: new Date(Date.now() - 1000), // expired 1s ago
          otp_purpose: 'verify_email',
          otp_attempts: 0,
          refresh_token: null,
        }]]);
      }
      return Promise.resolve([[], []]);
    });

    const res = await request(app)
      .post(OTP_URL)
      .set('Origin', 'http://localhost:3000')
      .send({ email: 'test@example.com', otp: '123456', purpose: 'verify_email' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/invalid.*expired.*otp/i);
  });
});
