const ApiError = require('../utils/ApiError');
const env = require('../config/env.config');

/**
 * Strict Origin and Referer validation middleware for CSRF protection.
 * Ensures that state-changing requests (POST, PUT, PATCH, DELETE) come from
 * an allowed origin/referer.
 */
const csrfProtection = (req, res, next) => {
  // Safe methods don't need CSRF protection
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Exempt webhooks from CSRF protection (external services don't send Origin)
  if (req.originalUrl.startsWith('/api/v1/orders/webhook')) {
    return next();
  }

  const origin = req.headers.origin || req.headers.referer;

  if (!origin) {
    return next(ApiError.forbidden('Missing Origin/Referer header for CSRF protection'));
  }

  let originURL;
  try {
    originURL = new URL(origin);
  } catch (e) {
    return next(ApiError.forbidden('Invalid Origin/Referer format'));
  }

  const LOCAL_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$/;

  if (env.NODE_ENV === 'development' && LOCAL_ORIGIN_REGEX.test(originURL.origin)) {
    return next();
  }

  const allowedOrigins = env.CORS_ORIGINS.split(',').map((o) => o.trim());

  const isAllowed = allowedOrigins.some(allowed => {
    try {
      return originURL.origin === new URL(allowed).origin;
    } catch {
      return origin === allowed;
    }
  });

  if (!isAllowed) {
    return next(ApiError.forbidden('Invalid Origin/Referer for CSRF protection'));
  }

  next();
};

module.exports = csrfProtection;
