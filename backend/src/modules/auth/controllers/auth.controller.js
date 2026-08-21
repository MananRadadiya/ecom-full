const asyncHandler = require('../../../common/middleware/asyncHandler');
const authService = require('../services/auth.service');
const ApiResponse = require('../../../common/utils/ApiResponse');
const { setAuthCookies, clearAuthCookies } = require('../../../common/utils/jwt');

/**
 * @route POST /api/v1/auth/register
 * @desc Register a new customer account
 * @access Public
 */
const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken, message } = await authService.register(req.body);
  if (accessToken && refreshToken) {
    setAuthCookies(res, accessToken, refreshToken, false);
  }
  ApiResponse.created(user, message || 'Registration successful.').send(res);
});

/**
 * @route POST /api/v1/auth/login
 * @desc Login with email and password
 * @access Public
 */
const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken, rememberMe } = await authService.login(req.body);
  const isAdmin = req.headers['x-app-source'] === 'admin';
  const prefix = isAdmin ? 'admin_' : '';
  // Allow simultaneous login to both apps
  setAuthCookies(res, accessToken, refreshToken, rememberMe, prefix);
  ApiResponse.ok(user, 'Login successful').send(res);
});

/**
 * @route POST /api/v1/auth/mobile-login
 * @desc Request OTP for mobile login
 * @access Public
 */
const requestMobileOTP = asyncHandler(async (req, res) => {
  const result = await authService.requestMobileOTP(req.body.mobile);
  ApiResponse.ok(null, result.message).send(res);
});

/**
 * @route POST /api/v1/auth/request-verification
 * @desc Request OTP for account verification
 * @access Private
 */
const requestVerificationOTP = asyncHandler(async (req, res) => {
  const result = await authService.requestVerificationOTP(req.user.id);
  ApiResponse.ok(null, result.message).send(res);
});

/**
 * @route POST /api/v1/auth/email-login
 * @desc Request OTP for email login
 * @access Public
 */
const requestEmailOTP = asyncHandler(async (req, res) => {
  const result = await authService.requestEmailOTP(req.body.email);
  ApiResponse.ok(null, result.message).send(res);
});

/**
 * @route POST /api/v1/auth/verify-otp
 * @desc Verify OTP for email/mobile/password reset
 * @access Public
 */
const verifyOTP = asyncHandler(async (req, res) => {
  const result = await authService.verifyOTP(req.body);

  if (result.accessToken) {
    const isAdmin = req.headers['x-app-source'] === 'admin';
    const prefix = isAdmin ? 'admin_' : '';
    setAuthCookies(res, result.accessToken, result.refreshToken, false, prefix);
    ApiResponse.ok(result.user, 'Login successful').send(res);
  } else {
    ApiResponse.ok(null, result.message).send(res);
  }
});

/**
 * @route POST /api/v1/auth/forgot-password
 * @desc Send password reset OTP
 * @access Public
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  ApiResponse.ok(null, result.message).send(res);
});

/**
 * @route POST /api/v1/auth/reset-password
 * @desc Reset password using OTP
 * @access Public
 */
const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  const prefix = req.headers['x-app-source'] === 'admin' ? 'admin_' : '';
  clearAuthCookies(res, prefix);
  ApiResponse.ok(null, result.message).send(res);
});

/**
 * @route POST /api/v1/auth/refresh
 * @desc Refresh access token
 * @access Public (needs refresh cookie)
 */
const refresh = asyncHandler(async (req, res) => {
  const prefix = req.headers['x-app-source'] === 'admin' ? 'admin_' : '';
  const currentRefreshToken = req.cookies?.[`${prefix}refreshToken`];
  const { accessToken, refreshToken, rememberMe } = await authService.refreshToken(currentRefreshToken);
  setAuthCookies(res, accessToken, refreshToken, rememberMe, prefix);
  ApiResponse.ok(null, 'Token refreshed').send(res);
});

/**
 * @route POST /api/v1/auth/logout
 * @desc Logout user
 * @access Private
 */
const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await authService.logout(req.user.id);
  }
  const prefix = req.headers['x-app-source'] === 'admin' ? 'admin_' : '';
  // Clear both prefixed and un-prefixed to fully clean up
  clearAuthCookies(res, '');
  clearAuthCookies(res, 'admin_');
  ApiResponse.ok(null, 'Logged out successfully').send(res);
});

/**
 * @route GET /api/v1/auth/me
 * @desc Get current user
 * @access Private
 */
const getMe = asyncHandler(async (req, res) => {
  ApiResponse.ok(req.user, 'User profile retrieved').send(res);
});

module.exports = {
  register,
  login,
  requestMobileOTP,
  requestEmailOTP,
  requestVerificationOTP,
  verifyOTP,
  forgotPassword,
  resetPassword,
  refresh,
  logout,
  getMe,
};