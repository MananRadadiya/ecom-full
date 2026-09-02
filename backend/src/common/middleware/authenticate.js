const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/jwt');
const pool = require('../config/db.config');

/**
 * Authentication middleware.
 * Verifies JWT from httpOnly cookie and attaches user + role permissions to req.
 */
const authenticate = async (req, res, next) => {
  try {
    const prefix = req.headers['x-app-source'] === 'admin' ? 'admin_' : '';
    const token = req.cookies?.[`${prefix}accessToken`];

    if (!token) {
      throw ApiError.unauthorized('Please log in to access this resource');
    }

    // Verify token
    const decoded = verifyAccessToken(token);

    // Fetch user from MySQL
    const [rows] = await pool.query(
      `SELECT id, name, email, role, status, mobile, admin_role_id, password_changed_at, created_at, updated_at
       FROM users
       WHERE id = ?`,
      [decoded.id]
    );

    const user = rows[0];

    if (!user) {
      throw ApiError.unauthorized('User no longer exists');
    }

    if (user.status !== 'active' && user.status !== 'pending') {
      throw ApiError.forbidden('Your account has been deactivated or blocked');
    }

    // Check if password was changed after token was issued
    if (user.password_changed_at) {
      const changedTimestamp = parseInt(new Date(user.password_changed_at).getTime() / 1000, 10);
      if (decoded.iat < changedTimestamp) {
        throw ApiError.unauthorized('Password recently changed. Please log in again.');
      }
    }

    // If user is admin or super_admin, load dynamic role details
    if (user.role === 'admin' || user.role === 'super_admin') {
      if (user.role === 'super_admin' || !user.admin_role_id) {
        // Super Admin or implicit super admin
        user.adminRole = {
          id: user.admin_role_id || 1,
          name: user.role === 'super_admin' ? 'Super Admin' : 'Administrator',
          isSuperAdmin: true,
          isSystem: true,
          permissions: [],
        };
      } else {
        const [roleRows] = await pool.query('SELECT * FROM roles WHERE id = ?', [user.admin_role_id]);
        if (roleRows[0]) {
          const [permRows] = await pool.query('SELECT module, actions FROM role_permissions WHERE role_id = ?', [user.admin_role_id]);
          const permissions = permRows.map(p => ({
            module: p.module,
            actions: typeof p.actions === 'string' ? JSON.parse(p.actions) : p.actions,
          }));
          user.adminRole = {
            id: roleRows[0].id,
            name: roleRows[0].name,
            description: roleRows[0].description,
            isSuperAdmin: !!roleRows[0].is_super_admin,
            isSystem: !!roleRows[0].is_system,
            permissions,
          };
        }
      }
    }

    // Attach user to request
    user._id = user.id;
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof ApiError) {
      return next(error);
    }
    next(ApiError.unauthorized('Invalid or expired token'));
  }
};

module.exports = authenticate;
