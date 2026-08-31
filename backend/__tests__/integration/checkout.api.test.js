/**
 * Checkout API Integration Tests
 *
 * Tests the checkout flow using mocked DB.
 * Follows the same pattern as auth.api.test.js.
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

// Mock DB before app loads
const mockQuery = jest.fn().mockResolvedValue([[], []]);
const mockConn = {
  query: jest.fn().mockResolvedValue([[], []]),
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
const jwt = require('jsonwebtoken');
const app = require('../../server');

function generateToken(userId = 1, role = 'customer') {
  return jwt.sign({ id: userId, role }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });
}

describe('Checkout API', () => {
  const customerToken = generateToken(1, 'customer');

  beforeEach(() => {
    mockQuery.mockReset();
    mockConn.query.mockReset();
    mockQuery.mockResolvedValue([[], []]);
    mockConn.query.mockResolvedValue([[], []]);
  });

  it('should return 401 without authentication', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send({ addressId: 1, paymentMethod: 'cod' });
    expect([401, 403]).toContain(res.status);
  });

  it('should reject checkout with empty cart', async () => {
    // Mock: user exists
    mockQuery.mockImplementation((sql) => {
      const q = typeof sql === 'string' ? sql : '';
      // Cart lookup returns a cart
      if (q.includes('carts') && q.includes('user_id')) {
        return Promise.resolve([[{ id: 1, user_id: 1 }]]);
      }
      // Cart items returns EMPTY
      if (q.includes('cart_items') || q.includes('ci.cart_id')) {
        return Promise.resolve([[]]);
      }
      return Promise.resolve([[], []]);
    });

    const res = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ addressId: 1, paymentMethod: 'cod' });

    // Should fail because cart is empty
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});
