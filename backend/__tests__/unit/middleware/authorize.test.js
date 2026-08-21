/**
 * Unit tests for the authorize middleware.
 */
const authorize = require('../../../src/common/middleware/authorize');
const ApiError = require('../../../src/common/utils/ApiError');

describe('Authorize Middleware', () => {
  function mockReq(user = null) {
    return { user };
  }
  function mockRes() {
    return {};
  }

  it('should call next() when user has an allowed role', () => {
    const middleware = authorize('admin', 'customer');
    const req = mockReq({ role: 'customer' });
    const next = jest.fn();

    middleware(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith();
  });

  it('should reject when user role is not in allowed list', () => {
    const middleware = authorize('admin');
    const req = mockReq({ role: 'customer' });
    const next = jest.fn();

    middleware(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  it('should implicitly allow super_admin when admin is allowed', () => {
    const middleware = authorize('admin');
    const req = mockReq({ role: 'super_admin' });
    const next = jest.fn();

    middleware(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith();
  });

  it('should return 401 when user is not attached to request', () => {
    const middleware = authorize('admin');
    const req = mockReq(null);
    const next = jest.fn();

    middleware(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next.mock.calls[0][0].statusCode).toBe(401);
  });

  it('should handle multiple roles', () => {
    const middleware = authorize('admin', 'customer', 'deliveryPartner');
    const req = mockReq({ role: 'deliveryPartner' });
    const next = jest.fn();

    middleware(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith();
  });
});
