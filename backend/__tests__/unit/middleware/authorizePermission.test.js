/**
 * Unit tests for authorizePermission middleware (granular RBAC).
 *
 * Covers:
 *  - Non-admin user → 403
 *  - SUPER_ADMIN (no adminRoleId) → always allow
 *  - Admin with adminRoleId where isSuperAdmin=true → allow
 *  - Admin WITH role that grants the specific permission → allow
 *  - Admin WITH role that does NOT grant the permission → 403
 *  - Admin WITH deleted/missing role → 403 (fail closed)
 *  - Role object is cached on req._loadedAdminRole (no duplicate DB calls)
 *  - Unauthenticated user (no req.user) → 401
 */

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.COOKIE_SECURE = 'false';

jest.mock('../../../src/common/config/db.config', () => ({
  query: jest.fn(),
  getConnection: jest.fn(),
  testConnection: jest.fn(),
}));

// ── Mock roleModel ────────────────────────────────────────────────────────
const mockRoleModel = {
  findById: jest.fn(),
};
jest.mock('../../../src/modules/role/models/role.model', () => mockRoleModel);

const authorizePermission = require('../../../src/common/middleware/authorizePermission');
const ApiError = require('../../../src/common/utils/ApiError');

// ─── Role factory ─────────────────────────────────────────────────────────

/** Build a mock role object with a working .can() helper. */
function makeRole({ isSuperAdmin = false, permissions = {} } = {}) {
  return {
    isSuperAdmin,
    permissions,
    can(module, action) {
      if (this.isSuperAdmin) return true;
      const actions = this.permissions[module] || [];
      return actions.includes(action);
    },
  };
}

// ─── Request factory ──────────────────────────────────────────────────────

function makeReq(userOverrides = {}) {
  return {
    user: { role: 'admin', admin_role_id: null, ...userOverrides },
    _loadedAdminRole: undefined,
  };
}

function makeRes() { return {}; }

// ───────────────────────────────────────────────────────────────────────────

describe('authorizePermission middleware', () => {
  afterEach(() => jest.clearAllMocks());

  // ─── No user ────────────────────────────────────────────────────────────

  it('should call next(401) when req.user is absent', async () => {
    const middleware = authorizePermission('products', 'create');
    const req = { user: null };
    const next = jest.fn();

    await middleware(req, makeRes(), next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next.mock.calls[0][0].statusCode).toBe(401);
  });

  // ─── Non-admin user ─────────────────────────────────────────────────────

  it('should call next(403) for a customer role', async () => {
    const middleware = authorizePermission('products', 'create');
    const req = makeReq({ role: 'customer' });
    const next = jest.fn();

    await middleware(req, makeRes(), next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  it('should call next(403) for a deliveryPartner role', async () => {
    const middleware = authorizePermission('orders', 'read');
    const req = makeReq({ role: 'deliveryPartner' });
    const next = jest.fn();

    await middleware(req, makeRes(), next);

    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  // ─── SUPER_ADMIN (no adminRoleId) ────────────────────────────────────────

  it('should allow super_admin role even with no adminRoleId assigned', async () => {
    const middleware = authorizePermission('products', 'create');
    const req = makeReq({ role: 'super_admin', admin_role_id: null });
    const next = jest.fn();

    await middleware(req, makeRes(), next);

    expect(next).toHaveBeenCalledWith(); // no error argument
    expect(mockRoleModel.findById).not.toHaveBeenCalled();
  });

  // ─── Admin with no adminRoleId (not super_admin) ─────────────────────────

  it('should return 403 for admin without adminRoleId who is not super_admin', async () => {
    const middleware = authorizePermission('products', 'create');
    const req = makeReq({ role: 'admin', admin_role_id: null });
    const next = jest.fn();

    await middleware(req, makeRes(), next);

    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  // ─── Admin WITH adminRoleId that is super_admin role ──────────────────────

  it('should allow admin with isSuperAdmin role', async () => {
    const middleware = authorizePermission('products', 'delete');
    const req = makeReq({ role: 'admin', admin_role_id: 1 });
    const next = jest.fn();

    mockRoleModel.findById.mockResolvedValue(makeRole({ isSuperAdmin: true }));

    await middleware(req, makeRes(), next);

    expect(next).toHaveBeenCalledWith(); // pass-through
  });

  // ─── Admin WITH role that grants the permission ──────────────────────────

  it('should allow when role has the required module+action permission', async () => {
    const middleware = authorizePermission('orders', 'update');
    const req = makeReq({ role: 'admin', admin_role_id: 2 });
    const next = jest.fn();

    mockRoleModel.findById.mockResolvedValue(
      makeRole({ permissions: { orders: ['read', 'update'] } })
    );

    await middleware(req, makeRes(), next);

    expect(next).toHaveBeenCalledWith(); // pass
  });

  // ─── Admin WITH role that LACKS the permission ───────────────────────────

  it('should return 403 when role does not grant the required permission', async () => {
    const middleware = authorizePermission('products', 'delete');
    const req = makeReq({ role: 'admin', admin_role_id: 3 });
    const next = jest.fn();

    mockRoleModel.findById.mockResolvedValue(
      makeRole({ permissions: { products: ['read'] } }) // only read, not delete
    );

    await middleware(req, makeRes(), next);

    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  it('should return 403 when role has no permissions at all', async () => {
    const middleware = authorizePermission('inventory', 'create');
    const req = makeReq({ role: 'admin', admin_role_id: 4 });
    const next = jest.fn();

    mockRoleModel.findById.mockResolvedValue(makeRole({ permissions: {} }));

    await middleware(req, makeRes(), next);

    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  // ─── Deleted / missing role ───────────────────────────────────────────────

  it('should return 403 (fail-closed) when adminRole no longer exists in DB', async () => {
    const middleware = authorizePermission('products', 'create');
    const req = makeReq({ role: 'admin', admin_role_id: 99 });
    const next = jest.fn();

    mockRoleModel.findById.mockResolvedValue(null); // role deleted

    await middleware(req, makeRes(), next);

    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  // ─── Role caching (req._loadedAdminRole) ─────────────────────────────────

  it('should NOT query DB again if role is already cached on req._loadedAdminRole', async () => {
    const cachedRole = makeRole({ permissions: { reports: ['read'] } });

    const mw1 = authorizePermission('reports', 'read');
    const mw2 = authorizePermission('reports', 'read');

    const req = makeReq({ role: 'admin', admin_role_id: 5 });
    req._loadedAdminRole = cachedRole; // pre-set the cache
    const next = jest.fn();

    await mw1(req, makeRes(), next);
    await mw2(req, makeRes(), next);

    // findById should never have been called because the role was cached
    expect(mockRoleModel.findById).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('should cache the loaded role after the first DB call', async () => {
    const role = makeRole({ permissions: { coupons: ['create'] } });
    mockRoleModel.findById.mockResolvedValue(role);

    const middleware = authorizePermission('coupons', 'create');
    const req = makeReq({ role: 'admin', admin_role_id: 6 });
    const next = jest.fn();

    await middleware(req, makeRes(), next);

    expect(req._loadedAdminRole).toBe(role);
    expect(mockRoleModel.findById).toHaveBeenCalledTimes(1);
  });

  // ─── Module-action specificity ────────────────────────────────────────────

  it('should reject access to a different module even if another module is granted', async () => {
    const middleware = authorizePermission('customers', 'delete');
    const req = makeReq({ role: 'admin', admin_role_id: 7 });
    const next = jest.fn();

    mockRoleModel.findById.mockResolvedValue(
      makeRole({ permissions: { products: ['delete'] } }) // products ok but customers not
    );

    await middleware(req, makeRes(), next);

    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  it('should reject a different action on the same module', async () => {
    const middleware = authorizePermission('products', 'delete');
    const req = makeReq({ role: 'admin', admin_role_id: 8 });
    const next = jest.fn();

    mockRoleModel.findById.mockResolvedValue(
      makeRole({ permissions: { products: ['read', 'create'] } }) // not delete
    );

    await middleware(req, makeRes(), next);

    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  // ─── Error propagation ────────────────────────────────────────────────────

  it('should call next(err) when roleModel.findById throws', async () => {
    const dbError = new Error('DB connection lost');
    mockRoleModel.findById.mockRejectedValue(dbError);

    const middleware = authorizePermission('products', 'create');
    const req = makeReq({ role: 'admin', admin_role_id: 9 });
    const next = jest.fn();

    await middleware(req, makeRes(), next);

    expect(next).toHaveBeenCalledWith(dbError);
  });
});
