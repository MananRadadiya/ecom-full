const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authenticate = require('../../../common/middleware/authenticate');
const validate = require('../../../common/middleware/validate');
const {
  registerSchema,
  loginSchema,
  mobileLoginSchema,
  verifyOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require('../validators/auth.validator');
const { authLimiter, otpLimiter } = require('../../../common/middleware/rateLimiter');

// Public routes
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/email-login', otpLimiter, authController.requestEmailOTP);
router.post('/mobile-login', otpLimiter, validate(mobileLoginSchema), authController.requestMobileOTP);
router.post('/verify-otp', authLimiter, validate(verifyOtpSchema), authController.verifyOTP);
router.post('/forgot-password', otpLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authController.resetPassword);
router.post('/refresh', authController.refresh);

// Protected routes
router.post('/logout', authenticate, authController.logout);
router.post('/request-verification', authenticate, otpLimiter, authController.requestVerificationOTP);
router.get('/me', authenticate, authController.getMe);

module.exports = router;
