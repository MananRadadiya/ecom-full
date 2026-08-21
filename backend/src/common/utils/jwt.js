const jwt = require('jsonwebtoken');
const env = require('../config/env.config');

/**
 * Generate access token (short-lived).
 */
const generateAccessToken = (userId, role) => {
  return jwt.sign(
    { id: userId, role },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRY }
  );
};

/**
 * Generate refresh token (long-lived).
 * When rememberMe is true, extend the lifetime to 30 days.
 * The rememberMe flag is embedded in the token so it survives rotation.
 */
const generateRefreshToken = (userId, rememberMe = false) => {
  return jwt.sign(
    { id: userId, rememberMe },
    env.JWT_REFRESH_SECRET,
    { expiresIn: rememberMe ? '30d' : '1d' }
  );
};

/**
 * Verify access token.
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, env.JWT_ACCESS_SECRET);
};

/**
 * Verify refresh token.
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, env.JWT_REFRESH_SECRET);
};

/**
 * Set authentication cookies on response.
 * The refresh cookie lifetime mirrors the rememberMe choice (30d vs 7d).
 */
const setAuthCookies = (res, accessToken, refreshToken, rememberMe = false, prefix = '') => {
  const cookieOptions = {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
    domain: env.NODE_ENV === 'production' ? env.COOKIE_DOMAIN : undefined,
  };

  res.cookie(`${prefix}accessToken`, accessToken, {
    ...cookieOptions,
    maxAge: 24 * 60 * 60 * 1000, // 1 day
  });

  res.cookie(`${prefix}refreshToken`, refreshToken, {
    ...cookieOptions,
    maxAge: (rememberMe ? 30 : 1) * 24 * 60 * 60 * 1000, // 30 days if remembered, else 1 day
    path: '/api/v1/auth', // Only send on auth routes
  });

  res.cookie(`${prefix}isLoggedIn`, '1', {
    secure: env.COOKIE_SECURE,
    sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
    domain: env.NODE_ENV === 'production' ? env.COOKIE_DOMAIN : undefined,
    maxAge: (rememberMe ? 30 : 1) * 24 * 60 * 60 * 1000,
  });
};

/**
 * Clear authentication cookies.
 */
const clearAuthCookies = (res, prefix = '') => {
  const cookieOptions = {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
  };

  res.clearCookie(`${prefix}accessToken`, cookieOptions);
  res.clearCookie(`${prefix}refreshToken`, { ...cookieOptions, path: '/api/v1/auth' });
  res.clearCookie(`${prefix}isLoggedIn`, cookieOptions);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setAuthCookies,
  clearAuthCookies,
};