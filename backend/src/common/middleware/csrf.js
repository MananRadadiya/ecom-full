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
