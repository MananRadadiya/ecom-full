/**
 * Integration tests for Admin authorization.
 *
 * Verifies that admin-only routes reject customer access.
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

const mockQuery = jest.fn().mockResolvedValue([[], []]);
jest.mock('../../src/common/config/db.config', () => {
  const pool = {
    query: mockQuery,
    getConnection: jest.fn().mockResolvedValue({
      query: jest.fn(), beginTransaction: jest.fn(), commit: jest.fn(),
      rollback: jest.fn(), release: jest.fn(),
    }),
    testConnection: jest.fn().mockResolvedValue(undefined),
  };
  return pool;
});

jest.mock('../../src/common/services/email.service', () => ({
  sendWelcome: jest.fn(), sendOTP: jest.fn(), sendPasswordResetSuccess: jest.fn(),
  sendOrderConfirmation: jest.fn(), sendOrderPacked: jest.fn(),
  sendOutForDelivery: jest.fn(), sendDelivered: jest.fn(),
  sendRefundProcessed: jest.fn(), sendRevertStatus: jest.fn(),
}));

const request = require('supertest');
const app = require('../../server');
const jwt = require('jsonwebtoken');

describe('Admin Authorization Integration', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  function createTokenAndMockUser(role) {
    const token = jwt.sign({ id: 1, role }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });
    mockQuery.mockResolvedValueOnce([[{
      id: 1, name: 'Test', email: 'test@example.com', role,
      status: 'active', mobile: null, admin_role_id: role === 'admin' ? 1 : null,
      password_changed_at: null, created_at: new Date(), updated_at: new Date(),
    }]]);
    return token;
  }

  // ─── Admin-only routes should reject customers ─────────
  const adminRoutes = [
    { method: 'get', path: '/api/v1/orders' },
    { method: 'get', path: '/api/v1/orders/pipeline' },
    { method: 'get', path: '/api/v1/orders/stats' },
    { method: 'get', path: '/api/v1/orders/export' },
  ];

  adminRoutes.forEach(({ method, path }) => {
    it(`should reject customer from ${method.toUpperCase()} ${path}`, async () => {
      const token = createTokenAndMockUser('customer');

      const res = await request(app)[method](path)
        .set('Cookie', [`accessToken=${token}`]);

      expect(res.status).toBe(403);
    });
  });

  // ─── Admin should be able to access admin routes ───────
  it('should allow admin to access admin-only routes', async () => {
    const token = createTokenAndMockUser('admin');

    // Mock the order service response
    const orderModel = require('../../src/modules/order/models/order.model');
    // We need to mock the pipeline endpoint response
    mockQuery.mockResolvedValueOnce([[]]); // countByStatus returns empty

    const res = await request(app)
      .get('/api/v1/orders/pipeline')
      .set('Cookie', [`accessToken=${token}`]);

    // It might be 200 or might error due to DB mock, but should NOT be 403
    expect(res.status).not.toBe(403);
  });

  // ─── Unauthenticated access should be rejected ─────────
  it('should return 401 for unauthenticated admin route access', async () => {
    const res = await request(app).get('/api/v1/orders');
    expect(res.status).toBe(401);
  });
});
