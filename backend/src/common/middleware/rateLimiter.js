const rateLimit = require('express-rate-limit');
const ApiError = require('../utils/ApiError');

/**
 * Global rate limiter for the API to prevent general abuse
 */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5000, // Increased limit for admin operations
  handler: (req, res, next) => {
    next(ApiError.tooManyRequests('Too many requests from this IP, please try again after 15 minutes.'));
  },
});

/**
 * Strict rate limiter for authentication endpoints to prevent brute-force attacks
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 requests per windowMs for auth routes
  handler: (req, res, next) => {
    next(ApiError.tooManyRequests('Too many authentication attempts from this IP, please try again after 15 minutes.'));
  },
});

/**
 * Very strict rate limiter for OTP requests to prevent SMS/Email abuse
 */
const otpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // limit each IP to 5 OTP requests per hour
  handler: (req, res, next) => {
    next(ApiError.tooManyRequests('Too many OTP requests from this IP, please try again after an hour.'));
  },
});

module.exports = {
  globalLimiter,
  authLimiter,
  otpLimiter,
};
