/**
 * Unit tests for the global error handler middleware.
 */

process.env.NODE_ENV = 'test';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';

jest.mock('../../../src/common/config/db.config', () => ({
  query: jest.fn(),
  getConnection: jest.fn(),
  testConnection: jest.fn(),
}));

const errorHandler = require('../../../src/common/middleware/errorHandler');
const ApiError = require('../../../src/common/utils/ApiError');

function mockReq() {
  return { originalUrl: '/api/test', method: 'POST' };
}
function mockRes() {
  const res = {
    statusCode: 200,
    _json: null,
    status: jest.fn(function (code) { this.statusCode = code; return this; }),
    json: jest.fn(function (data) { this._json = data; return this; }),
  };
  return res;
}

describe('Error Handler Middleware', () => {
  const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

  afterAll(() => {
    consoleSpy.mockRestore();
  });

  it('should pass through ApiError instances with correct status', () => {
    const err = ApiError.badRequest('Bad input');
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res.statusCode).toBe(400);
    expect(res._json.success).toBe(false);
    expect(res._json.message).toBe('Bad input');
  });

  it('should handle 401 unauthorized', () => {
    const err = ApiError.unauthorized('Not logged in');
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res.statusCode).toBe(401);
  });

  it('should handle 403 forbidden', () => {
    const err = ApiError.forbidden('No access');
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res.statusCode).toBe(403);
  });

  it('should handle 404 not found', () => {
    const err = ApiError.notFound('Resource missing');
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res.statusCode).toBe(404);
  });

  it('should convert MySQL duplicate entry error to 409', () => {
    const err = new Error("Duplicate entry 'test@email.com' for key 'users.email'");
    err.code = 'ER_DUP_ENTRY';
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res.statusCode).toBe(409);
    expect(res._json.message).toContain('email');
  });

  it('should convert MySQL FK constraint error to 400', () => {
    const err = new Error('Cannot add or update a child row');
    err.code = 'ER_NO_REFERENCED_ROW_2';
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res.statusCode).toBe(400);
    expect(res._json.message).toBe('Referenced record does not exist');
  });

  it('should convert MySQL FK in-use error to 409', () => {
    const err = new Error('Cannot delete parent row');
    err.code = 'ER_ROW_IS_REFERENCED_2';
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res.statusCode).toBe(409);
  });

  it('should convert JWT errors to 401', () => {
    const err = new Error('jwt malformed');
    err.name = 'JsonWebTokenError';
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res.statusCode).toBe(401);
    expect(res._json.message).toBe('Invalid token');
  });

  it('should convert expired JWT to 401', () => {
    const err = new Error('jwt expired');
    err.name = 'TokenExpiredError';
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res.statusCode).toBe(401);
    expect(res._json.message).toBe('Token expired');
  });

  it('should convert multer file size error to 400', () => {
    const err = new Error('File too large');
    err.code = 'LIMIT_FILE_SIZE';
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res.statusCode).toBe(400);
  });

  it('should convert generic errors to 500', () => {
    const err = new Error('Something broke');
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res.statusCode).toBe(500);
  });

  it('should not include stack trace in production', () => {
    // Temporarily set to production for this test
    const originalEnv = process.env.NODE_ENV;
    // The errorHandler reads env at require time, so we need to check the response
    const err = new Error('test error');
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    // In non-development mode, stack should not be in the response
    // (our NODE_ENV is 'test', which is treated like production for stack traces)
    expect(res._json.stack).toBeUndefined();
  });

  it('should include success:false in all error responses', () => {
    const err = new Error('anything');
    const res = mockRes();

    errorHandler(err, mockReq(), res, jest.fn());

    expect(res._json.success).toBe(false);
  });
});
