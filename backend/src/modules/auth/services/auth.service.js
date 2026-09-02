/**
 * Auth Service — MySQL version.
 *
 * Handles registration, login, OTP verification, password reset,
 * token refresh, and logout. All database operations use the mysql2 pool
 * via the UserRepository.
 */
const bcrypt = require('bcryptjs');
const pool = require('../../../common/config/db.config');
const userRepository = require('../../user/models/user.model');
const emailService = require('../../../common/services/email.service');
const ApiError = require('../../../common/utils/ApiError');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../../../common/utils/jwt');
const { generateOTP, verifyOTP } = require('../../../common/utils/otp');

// In-memory store to track OTP attempts for brute-force protection
const otpAttemptsCache = new Map();

class AuthService {
  /**
   * Register a new customer account.
   */
  async register({ name, email, password, mobile, termsAccepted }) {
    // Check existing
    const existingEmail = await userRepository.findByEmail(email);
    if (existingEmail) {
      throw ApiError.conflict('An account with this email already exists');
    }

    if (mobile) {
      const existingMobile = await userRepository.findByMobile(mobile);
      if (existingMobile) {
        throw ApiError.conflict('An account with this mobile number already exists');
      }
    }

    // Create user (userRepository.create already hashes the password)
    const user = await userRepository.create({
      name,
      email: email.toLowerCase(),
      password,
      mobile: mobile || null,
      role: 'customer',
      status: 'pending',
    });

    // Create Customer profile via direct SQL
    await pool.query(
      `INSERT INTO customers (user_id, name, email, mobile, terms_accepted, terms_accepted_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        name,
        email.toLowerCase(),
        mobile || null,
        termsAccepted ? 1 : 0,
        termsAccepted ? new Date() : null,
      ]
    );

    // Send welcome email
    await emailService.sendWelcome(user);

    // Generate tokens for auto-login
    const accessToken = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken(user.id, false);
    await userRepository.setRefreshToken(user.id, refreshToken);

    // Clean user object for response (mysql2 returns plain objects already)
    const { password: _pw, ...userData } = user;

    return { user: userData, accessToken, refreshToken, message: 'Account created successfully' };
  }

  /**
   * Login with email and password.
   */
  async login({ email, password, rememberMe = false }) {
    // includePassword = true to get the password hash
    const user = await userRepository.findByEmail(email, true);

    if (!user) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    if (user.status !== 'active' && user.status !== 'pending') {
      throw ApiError.forbidden('Your account has been deactivated or blocked. Contact support.');
    }

    // Compare password using bcrypt directly
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    // Update last login
    await userRepository.updateLastLogin(user.id);

    // Generate tokens (rememberMe extends refresh token lifetime)
    const accessToken = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken(user.id, rememberMe);
    await userRepository.setRefreshToken(user.id, refreshToken);

    // Strip sensitive fields
    const { password: _pw, refresh_token: _rt, otp: _otp, ...userData } = user;

    // Attach dynamic adminRole for admin & super_admin accounts
    if (user.role === 'admin' || user.role === 'super_admin') {
      if (user.role === 'super_admin' || !user.admin_role_id) {
        userData.adminRole = {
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
          userData.adminRole = {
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

    return { user: userData, accessToken, refreshToken, rememberMe };
  }

  /**
   * Request OTP for mobile login.
   */
  async requestMobileOTP(mobile) {
    let user = await userRepository.findByMobile(mobile);

    if (!user) {
      throw ApiError.notFound('No account found with this mobile number');
    }

    if (user.status !== 'active') {
      throw ApiError.forbidden('Account is not active');
    }

    const otp = generateOTP();
    await userRepository.setOTP(user.id, {
      code: otp.code,
      expiresAt: otp.expiresAt,
      purpose: 'verify_mobile',
    });

    // Reset attempts on new OTP request
    otpAttemptsCache.delete(user.id);

    // Also send to email as backup
    if (user.email) {
      await emailService.sendOTP(user.email, otp.code, 'verify_mobile');
    }

    return { message: 'OTP sent to your mobile number' };
  }

  /**
   * Request OTP for email login.
   */
  async requestEmailOTP(email) {
    let user = await userRepository.findByEmail(email);

    if (!user) {
      throw ApiError.notFound('No account found with this email address');
    }

    if (user.status !== 'active') {
      throw ApiError.forbidden('Account is not active');
    }

    const otp = generateOTP();
    await userRepository.setOTP(user.id, {
      code: otp.code,
      expiresAt: otp.expiresAt,
      purpose: 'verify_email_login',
    });

    otpAttemptsCache.delete(user.id);

    await emailService.sendOTP(user.email, otp.code, 'verify_email_login');

    return { message: 'OTP sent to your email address' };
  }

  /**
   * Request OTP for account verification (when user is logged in but pending).
   */
  async requestVerificationOTP(userId) {
    let user = await userRepository.findById(userId);

    if (!user) {
      throw ApiError.notFound('User not found');
    }

    if (user.status !== 'pending') {
      throw ApiError.badRequest('Account is already verified');
    }

    const otp = generateOTP();
    await userRepository.setOTP(user.id, {
      code: otp.code,
      expiresAt: otp.expiresAt,
      purpose: 'verify_email',
    });

    otpAttemptsCache.delete(user.id);

    await emailService.sendOTP(user.email, otp.code, 'verify_email');

    return { message: 'Verification OTP sent to your email' };
  }

  /**
   * Verify OTP and complete login/verification.
   */
  async verifyOTP({ mobile, email, otp, purpose }) {
    let user;

    if (mobile) {
      user = await userRepository.findByMobile(mobile, true);
    } else if (email) {
      user = await userRepository.findByEmail(email, true);
    }

    if (!user) {
      throw ApiError.notFound('User not found');
    }

    const attempts = otpAttemptsCache.get(user.id) || 0;
    if (attempts >= 5) {
      throw ApiError.tooManyRequests('Too many failed OTP attempts. Please request a new OTP.');
    }

    const isValid = verifyOTP(otp, user.otp?.code, user.otp?.expiresAt);
    if (!isValid) {
      otpAttemptsCache.set(user.id, attempts + 1);
      throw ApiError.badRequest('Invalid or expired OTP');
    }

    // Clear OTP and reset attempts
    otpAttemptsCache.delete(user.id);
    await userRepository.clearOTP(user.id);

    // Handle based on purpose
    if (purpose === 'verify_email') {
      await userRepository.setEmailVerified(user.id);
      if (user.status === 'pending') {
        await userRepository.updateStatus(user.id, 'active');
        user.status = 'active';
      }
    } else if (purpose === 'verify_mobile') {
      await userRepository.setMobileVerified(user.id);
      if (user.status === 'pending') {
        await userRepository.updateStatus(user.id, 'active');
        user.status = 'active';
      }
    }

    // If this is a login flow (registration verification or mobile/email login), generate tokens
    if (purpose === 'verify_mobile' || purpose === 'verify_email' || purpose === 'verify_email_login') {
      await userRepository.updateLastLogin(user.id);
      const accessToken = generateAccessToken(user.id, user.role);
      const refreshToken = generateRefreshToken(user.id);
      await userRepository.setRefreshToken(user.id, refreshToken);

      const { password: _pw, refresh_token: _rt, otp: _otp, ...userData } = user;

      return { user: userData, accessToken, refreshToken };
    }

    return { message: 'Verification successful' };
  }

  /**
   * Forgot password — send OTP to email.
   */
  async forgotPassword(email) {
    const user = await userRepository.findByEmail(email);

    if (!user) {
      // Don't reveal if email exists
      return { message: 'If an account exists with this email, an OTP has been sent' };
    }

    const otp = generateOTP();
    await userRepository.setOTP(user.id, {
      code: otp.code,
      expiresAt: otp.expiresAt,
      purpose: 'reset_password',
    });

    await emailService.sendOTP(user.email, otp.code, 'reset_password');

    return { message: 'If an account exists with this email, an OTP has been sent' };
  }

  /**
   * Reset password using OTP.
   */
  async resetPassword({ email, otp, newPassword }) {
    const user = await userRepository.findByEmail(email, true);

    if (!user) {
      throw ApiError.badRequest('Invalid reset request');
    }

    const isValid = verifyOTP(otp, user.otp?.code, user.otp?.expiresAt);
    if (!isValid) {
      throw ApiError.badRequest('Invalid or expired OTP');
    }

    // Hash new password and update via SQL
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await pool.query(
      'UPDATE users SET password = ?, password_changed_at = NOW() WHERE id = ?',
      [hashedPassword, user.id]
    );

    // Clear OTP and refresh token
    await userRepository.clearOTP(user.id);
    await userRepository.clearRefreshToken(user.id);

    await emailService.sendPasswordResetSuccess(user.email);

    return { message: 'Password reset successful. Please log in with your new password.' };
  }

  /**
   * Refresh access token using refresh token.
   * Preserves the original rememberMe choice across rotation.
   */
  async refreshToken(currentRefreshToken) {
    if (!currentRefreshToken) {
      throw ApiError.unauthorized('No refresh token provided');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(currentRefreshToken);
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token');
    }

    const user = await userRepository.findByIdWithRefreshToken(decoded.id);

    if (!user || user.refresh_token !== currentRefreshToken) {
      // Possible token reuse — clear all refresh tokens
      if (user) await userRepository.clearRefreshToken(user.id);
      throw ApiError.unauthorized('Invalid refresh token. Please log in again.');
    }

    // Rotate refresh token, keeping the rememberMe lifetime
    const rememberMe = decoded.rememberMe === true;
    const accessToken = generateAccessToken(user.id, user.role);
    const newRefreshToken = generateRefreshToken(user.id, rememberMe);
    await userRepository.setRefreshToken(user.id, newRefreshToken);

    return { accessToken, refreshToken: newRefreshToken, rememberMe };
  }

  /**
   * Logout — clear tokens.
   */
  async logout(userId) {
    await userRepository.clearRefreshToken(userId);
    return { message: 'Logged out successfully' };
  }
}

module.exports = new AuthService();