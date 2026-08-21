/**
 * Integration tests for Auth API endpoints.
 *
 * These test the full HTTP request/response cycle using supertest.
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
const mockConnection = {
  query: jest.fn().mockResolvedValue([[], []]),
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn(),
};
jest.mock('../../src/common/config/db.config', () => {
  const pool = {
    query: mockQuery,
    getConnection: jest.fn().mockResolvedValue(mockConnection),
    testConnection: jest.fn().mockResolvedValue(undefined),
  };
  pool.testConnection = jest.fn().mockResolvedValue(undefined);
  return pool;
});

// Mock email
jest.mock('../../src/common/services/email.service', () => ({
  sendWelcome: jest.fn().mockResolvedValue(undefined),
  sendOTP: jest.fn().mockResolvedValue(undefined),
  sendPasswordResetSuccess: jest.fn().mockResolvedValue(undefined),
  sendOrderConfirmation: jest.fn().mockResolvedValue(undefined),
}));

// Mock user repository
const mockUserRepo = {
  findByEmail: jest.fn(),
  findByMobile: jest.fn(),
  findById: jest.fn(),
  findByIdWithRefreshToken: jest.fn(),
  create: jest.fn(),
  setRefreshToken: jest.fn().mockResolvedValue(undefined),
  clearRefreshToken: jest.fn().mockResolvedValue(undefined),
  setOTP: jest.fn().mockResolvedValue(undefined),
  clearOTP: jest.fn().mockResolvedValue(undefined),
  setEmailVerified: jest.fn().mockResolvedValue(undefined),
  setMobileVerified: jest.fn().mockResolvedValue(undefined),
  updateStatus: jest.fn().mockResolvedValue(undefined),
  updateLastLogin: jest.fn().mockResolvedValue(undefined),
};
jest.mock('../../src/modules/user/models/user.model', () => mockUserRepo);

const request = require('supertest');
const app = require('../../server');
const bcrypt = require('bcryptjs');

describe('Auth API Integration', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  // ─── POST /api/v1/auth/register ───────────────────────
  describe('POST /api/v1/auth/register', () => {
    it('should register a new user and return 201', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      mockUserRepo.create.mockResolvedValue({
        id: 1, name: 'Test User', email: 'test@example.com',
        role: 'customer', status: 'pending',
      });
      mockQuery.mockResolvedValue([{ insertId: 1 }]);

      const res = await request(app)
        .post('/api/v1/auth/register')
        .set('Origin', 'http://localhost:3000')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: 'Password@123',
          termsAccepted: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should return 409 for duplicate email', async () => {
      mockUserRepo.findByEmail.mockResolvedValue({ id: 1, email: 'test@example.com' });

      const res = await request(app)
        .post('/api/v1/auth/register')
        .set('Origin', 'http://localhost:3000')
        .send({
          name: 'Test', email: 'test@example.com', password: 'Password@123',
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('should return 400 for missing required fields', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .set('Origin', 'http://localhost:3000')
        .send({ email: 'test@example.com' }); // missing name and password

      expect(res.status).toBe(400);
    });
  });

  // ─── POST /api/v1/auth/login ──────────────────────────
  describe('POST /api/v1/auth/login', () => {
    it('should login with valid credentials', async () => {
      const hashed = await bcrypt.hash('Password@123', 12);
      mockUserRepo.findByEmail.mockResolvedValue({
        id: 1, name: 'Test', email: 'test@example.com',
        role: 'customer', status: 'active', password: hashed,
      });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .set('Origin', 'http://localhost:3000')
        .send({ email: 'test@example.com', password: 'Password@123' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      // Should set cookies
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('should return 401 for wrong password', async () => {
      const hashed = await bcrypt.hash('Password@123', 12);
      mockUserRepo.findByEmail.mockResolvedValue({
        id: 1, email: 'test@example.com', status: 'active', password: hashed,
      });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .set('Origin', 'http://localhost:3000')
        .send({ email: 'test@example.com', password: 'WrongPassword' });

      expect(res.status).toBe(401);
    });

    it('should return 401 for non-existent email', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/v1/auth/login')
        .set('Origin', 'http://localhost:3000')
        .send({ email: 'nobody@example.com', password: 'Test@1234' });

      expect(res.status).toBe(401);
    });
  });

  // ─── GET /api/v1/auth/me ──────────────────────────────
  describe('GET /api/v1/auth/me', () => {
    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
    });

    it('should return user profile with valid token', async () => {
      const jwt = require('jsonwebtoken');
      const token = jwt.sign({ id: 1, role: 'customer' }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });

      mockQuery.mockResolvedValueOnce([[{
        id: 1, name: 'Test', email: 'test@example.com',
        role: 'customer', status: 'active', mobile: null,
        admin_role_id: null, password_changed_at: null,
        created_at: new Date(), updated_at: new Date(),
      }]]);

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', [`accessToken=${token}`]);

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe('test@example.com');
    });
  });

  // ─── POST /api/v1/auth/logout ─────────────────────────
  describe('POST /api/v1/auth/logout', () => {
    it('should logout and clear cookies', async () => {
      const jwt = require('jsonwebtoken');
      const token = jwt.sign({ id: 1, role: 'customer' }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });

      mockQuery.mockResolvedValueOnce([[{
        id: 1, name: 'Test', email: 'test@example.com',
        role: 'customer', status: 'active', mobile: null,
        admin_role_id: null, password_changed_at: null,
        created_at: new Date(), updated_at: new Date(),
      }]]);

      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Origin', 'http://localhost:3000')
        .set('Cookie', [`accessToken=${token}`]);

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('Logged out');
    });
  });

  // ─── Health Check ─────────────────────────────────────
  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ─── 404 Handler ──────────────────────────────────────
  describe('Unknown routes', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/api/v1/nonexistent');
      expect(res.status).toBe(404);
    });
  });
});
