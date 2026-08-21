/**
 * Unit tests for the authenticate middleware.
 */

process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.NODE_ENV = 'test';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.COOKIE_SECURE = 'false';

const jwt = require('jsonwebtoken');

// Mock the db pool
const mockQuery = jest.fn();
jest.mock('../../../src/common/config/db.config', () => ({
  query: mockQuery,
  getConnection: jest.fn(),
  testConnection: jest.fn(),
}));

const authenticate = require('../../../src/common/middleware/authenticate');
const ApiError = require('../../../src/common/utils/ApiError');

function mockReq(overrides = {}) {
  return { body: {}, params: {}, query: {}, cookies: {}, headers: {}, user: null, originalUrl: '/test', method: 'GET', ...overrides };
}
function mockRes() {
  return { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
}

describe('Authenticate Middleware', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  const activeUser = {
    id: 1, name: 'Test', email: 'test@example.com', role: 'customer',
    status: 'active', mobile: null, admin_role_id: null,
    password_changed_at: null, created_at: new Date(), updated_at: new Date(),
  };

  it('should attach user to req for a valid token', async () => {
    const token = jwt.sign({ id: 1, role: 'customer' }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });
    const req = mockReq({ cookies: { accessToken: token }, headers: {} });
    const res = mockRes();
    const next = jest.fn();

    mockQuery.mockResolvedValueOnce([[activeUser]]);

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toBeDefined();
    expect(req.user.id).toBe(1);
    expect(req.user._id).toBe(1); // MongoDB compatibility alias
  });

  it('should return 401 when no token is present', async () => {
    const req = mockReq({ cookies: {}, headers: {} });
    const res = mockRes();
    const next = jest.fn();

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    const error = next.mock.calls[0][0];
    expect(error.statusCode).toBe(401);
  });

  it('should return 401 for an invalid/tampered token', async () => {
    const req = mockReq({ cookies: { accessToken: 'invalid.token.here' }, headers: {} });
    const res = mockRes();
    const next = jest.fn();

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next.mock.calls[0][0].statusCode).toBe(401);
  });

  it('should return 401 when user no longer exists in DB', async () => {
    const token = jwt.sign({ id: 999, role: 'customer' }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });
    const req = mockReq({ cookies: { accessToken: token }, headers: {} });
    const res = mockRes();
    const next = jest.fn();

    mockQuery.mockResolvedValueOnce([[]]); // No user found

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next.mock.calls[0][0].statusCode).toBe(401);
  });

  it('should return 403 for a blocked user', async () => {
    const token = jwt.sign({ id: 1, role: 'customer' }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });
    const req = mockReq({ cookies: { accessToken: token }, headers: {} });
    const res = mockRes();
    const next = jest.fn();

    mockQuery.mockResolvedValueOnce([[{ ...activeUser, status: 'blocked' }]]);

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  it('should allow pending users', async () => {
    const token = jwt.sign({ id: 1, role: 'customer' }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });
    const req = mockReq({ cookies: { accessToken: token }, headers: {} });
    const res = mockRes();
    const next = jest.fn();

    mockQuery.mockResolvedValueOnce([[{ ...activeUser, status: 'pending' }]]);

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user.status).toBe('pending');
  });

  it('should return 401 when password was changed after token was issued', async () => {
    const token = jwt.sign({ id: 1, role: 'customer' }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });
    const req = mockReq({ cookies: { accessToken: token }, headers: {} });
    const res = mockRes();
    const next = jest.fn();

    // password_changed_at is in the future relative to token iat
    const futureDate = new Date(Date.now() + 60000);
    mockQuery.mockResolvedValueOnce([[{ ...activeUser, password_changed_at: futureDate }]]);

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next.mock.calls[0][0].statusCode).toBe(401);
  });

  it('should use admin_ prefix for admin app source', async () => {
    const token = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });
    const req = mockReq({
      cookies: { admin_accessToken: token },
      headers: { 'x-app-source': 'admin' },
    });
    const res = mockRes();
    const next = jest.fn();

    mockQuery.mockResolvedValueOnce([[{ ...activeUser, role: 'admin' }]]);

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user.role).toBe('admin');
  });
});
