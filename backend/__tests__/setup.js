/**
 * Global test setup — runs before each test file.
 *
 * Mocks the database pool so tests never hit a real database,
 * and provides shared helpers for creating mock users, tokens, etc.
 */

// ─── Mock the DB pool ────────────────────────────────────
const mockQuery = jest.fn().mockResolvedValue([[], []]);
const mockGetConnection = jest.fn().mockResolvedValue({
  query: mockQuery,
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn(),
});

jest.mock('../src/common/config/db.config', () => {
  const pool = {
    query: mockQuery,
    getConnection: mockGetConnection,
    testConnection: jest.fn().mockResolvedValue(undefined),
  };
  pool.testConnection = jest.fn().mockResolvedValue(undefined);
  return pool;
});

// ─── Mock email service (never send real emails in tests) ─
jest.mock('../src/common/services/email.service', () => ({
  sendWelcome: jest.fn().mockResolvedValue(undefined),
  sendOTP: jest.fn().mockResolvedValue(undefined),
  sendPasswordResetSuccess: jest.fn().mockResolvedValue(undefined),
  sendOrderConfirmation: jest.fn().mockResolvedValue(undefined),
  sendOrderPacked: jest.fn().mockResolvedValue(undefined),
  sendOutForDelivery: jest.fn().mockResolvedValue(undefined),
  sendDelivered: jest.fn().mockResolvedValue(undefined),
  sendRefundProcessed: jest.fn().mockResolvedValue(undefined),
  sendRevertStatus: jest.fn().mockResolvedValue(undefined),
}));

// ─── Shared test helpers ──────────────────────────────────
const jwt = require('jsonwebtoken');

/**
 * Create a mock user object.
 */
function createMockUser(overrides = {}) {
  return {
    id: 1,
    _id: 1,
    name: 'Test User',
    email: 'test@example.com',
    role: 'customer',
    status: 'active',
    mobile: '9876543210',
    admin_role_id: null,
    password_changed_at: null,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  };
}

/**
 * Create a mock admin user object.
 */
function createMockAdmin(overrides = {}) {
  return createMockUser({
    id: 100,
    _id: 100,
    name: 'Admin User',
    email: 'admin@test.com',
    role: 'admin',
    admin_role_id: 1,
    ...overrides,
  });
}

/**
 * Generate a valid JWT access token for testing.
 */
function generateTestToken(userId = 1, role = 'customer') {
  return jwt.sign(
    { id: userId, role },
    process.env.JWT_ACCESS_SECRET || 'test_access_secret_1234567890',
    { expiresIn: '1h' }
  );
}

/**
 * Generate a valid JWT refresh token for testing.
 */
function generateTestRefreshToken(userId = 1, rememberMe = false) {
  return jwt.sign(
    { id: userId, rememberMe },
    process.env.JWT_REFRESH_SECRET || 'test_refresh_secret_1234567890',
    { expiresIn: '1d' }
  );
}

/**
 * Create Express-like mock request object.
 */
function mockReq(overrides = {}) {
  return {
    body: {},
    params: {},
    query: {},
    cookies: {},
    headers: {},
    user: null,
    originalUrl: '/test',
    method: 'GET',
    ...overrides,
  };
}

/**
 * Create Express-like mock response object.
 */
function mockRes() {
  const res = {
    statusCode: 200,
    _json: null,
    _cookies: {},
    status: jest.fn(function (code) { this.statusCode = code; return this; }),
    json: jest.fn(function (data) { this._json = data; return this; }),
    send: jest.fn(function (data) { this._data = data; return this; }),
    cookie: jest.fn(function (name, val, opts) { this._cookies[name] = { val, opts }; return this; }),
    clearCookie: jest.fn(function (name) { delete this._cookies[name]; return this; }),
    setHeader: jest.fn(),
  };
  return res;
}

/**
 * Create Express next function.
 */
function mockNext() {
  return jest.fn();
}

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';

// Export helpers for use in test files
global.testHelpers = {
  createMockUser,
  createMockAdmin,
  generateTestToken,
  generateTestRefreshToken,
  mockReq,
  mockRes,
  mockNext,
  mockQuery,
  mockGetConnection,
};
