const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/jwt');
const pool = require('../config/db.config');

/**
 * Authentication middleware.
 * Verifies JWT from httpOnly cookie and attaches user to req.
 *
 * Uses a direct SQL query instead of the old Mongoose User.findById().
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

    if (user.status !== 'active') {
      const allowedForPending = ['/auth/request-verification', '/auth/me', '/auth/logout', '/auth/verify-otp'];
      const isAllowed = allowedForPending.some(path => req.originalUrl.includes(path));
      
      if (user.status === 'pending' && !isAllowed) {
        throw ApiError.forbidden('Your account is pending verification. Please verify to continue.');
      } else if (user.status !== 'pending') {
        throw ApiError.forbidden('Your account has been deactivated or blocked');
      }
    }

    // Check if password was changed after token was issued
    if (user.password_changed_at) {
      const changedTimestamp = parseInt(new Date(user.password_changed_at).getTime() / 1000, 10);
      if (decoded.iat < changedTimestamp) {
        throw ApiError.unauthorized('Password recently changed. Please log in again.');
      }
    }

    // Attach user to request (same shape as before, but from MySQL row)
    // Add _id alias so controllers referencing req.user._id (MongoDB convention) still work.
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
