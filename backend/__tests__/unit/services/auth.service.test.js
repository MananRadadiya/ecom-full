/**
 * Unit tests for AuthService.
 */

process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.NODE_ENV = 'test';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.COOKIE_SECURE = 'false';

const mockQuery = jest.fn();
const mockConnection = {
  query: jest.fn(),
  beginTransaction: jest.fn(),
  commit: jest.fn(),
  rollback: jest.fn(),
  release: jest.fn(),
};
jest.mock('../../../src/common/config/db.config', () => ({
  query: mockQuery,
  getConnection: jest.fn().mockResolvedValue(mockConnection),
  testConnection: jest.fn(),
}));

// Mock user repository
const mockUserRepo = {
  findByEmail: jest.fn(),
  findByMobile: jest.fn(),
  findById: jest.fn(),
  findByIdWithRefreshToken: jest.fn(),
  create: jest.fn(),
  setRefreshToken: jest.fn(),
  clearRefreshToken: jest.fn(),
  setOTP: jest.fn(),
  clearOTP: jest.fn(),
  setEmailVerified: jest.fn(),
  setMobileVerified: jest.fn(),
  updateStatus: jest.fn(),
  updateLastLogin: jest.fn(),
};
jest.mock('../../../src/modules/user/models/user.model', () => mockUserRepo);

// Mock email service
jest.mock('../../../src/common/services/email.service', () => ({
  sendWelcome: jest.fn().mockResolvedValue(undefined),
  sendOTP: jest.fn().mockResolvedValue(undefined),
  sendPasswordResetSuccess: jest.fn().mockResolvedValue(undefined),
}));

const AuthService = require('../../../src/modules/auth/services/auth.service');
const ApiError = require('../../../src/common/utils/ApiError');
const bcrypt = require('bcryptjs');

describe('AuthService', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  // ─── Registration ────────────────────────────────────
  describe('register', () => {
    it('should register a new user successfully', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      mockUserRepo.create.mockResolvedValue({
        id: 1, name: 'Test', email: 'test@example.com', role: 'customer', status: 'pending',
      });
      mockQuery.mockResolvedValue([{ insertId: 1 }]);
      mockUserRepo.setRefreshToken.mockResolvedValue(undefined);

      const result = await AuthService.register({
        name: 'Test', email: 'test@example.com', password: 'Password@123', termsAccepted: true,
      });

      expect(result.user).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.user.email).toBe('test@example.com');
    });

    it('should throw conflict when email already exists', async () => {
      mockUserRepo.findByEmail.mockResolvedValue({ id: 1, email: 'test@example.com' });

      await expect(
        AuthService.register({ name: 'Test', email: 'test@example.com', password: 'Pass@123' })
      ).rejects.toThrow(ApiError);

      await expect(
        AuthService.register({ name: 'Test', email: 'test@example.com', password: 'Pass@123' })
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    it('should throw conflict when mobile already exists', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      mockUserRepo.findByMobile.mockResolvedValue({ id: 2, mobile: '9876543210' });

      await expect(
        AuthService.register({
          name: 'Test', email: 'new@example.com', password: 'Pass@123', mobile: '9876543210',
        })
      ).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  // ─── Login ────────────────────────────────────────────
  describe('login', () => {
    it('should login with valid credentials', async () => {
      const hashedPass = await bcrypt.hash('Password@123', 12);
      mockUserRepo.findByEmail.mockResolvedValue({
        id: 1, name: 'Test', email: 'test@example.com', role: 'customer',
        status: 'active', password: hashedPass,
      });
      mockUserRepo.updateLastLogin.mockResolvedValue(undefined);
      mockUserRepo.setRefreshToken.mockResolvedValue(undefined);

      const result = await AuthService.login({
        email: 'test@example.com', password: 'Password@123',
      });

      expect(result.user).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(result.user.password).toBeUndefined(); // password stripped
    });

    it('should throw 401 for wrong password', async () => {
      const hashedPass = await bcrypt.hash('Password@123', 12);
      mockUserRepo.findByEmail.mockResolvedValue({
        id: 1, email: 'test@example.com', status: 'active', password: hashedPass,
      });

      await expect(
        AuthService.login({ email: 'test@example.com', password: 'WrongPass' })
      ).rejects.toMatchObject({ statusCode: 401 });
    });

    it('should throw 401 for non-existent email', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);

      await expect(
        AuthService.login({ email: 'nobody@example.com', password: 'Test' })
      ).rejects.toMatchObject({ statusCode: 401 });
    });

    it('should throw 403 for blocked/deactivated user', async () => {
      const hashedPass = await bcrypt.hash('Password@123', 12);
      mockUserRepo.findByEmail.mockResolvedValue({
        id: 1, email: 'test@example.com', status: 'blocked', password: hashedPass,
      });

      await expect(
        AuthService.login({ email: 'test@example.com', password: 'Password@123' })
      ).rejects.toMatchObject({ statusCode: 403 });
    });
  });

  // ─── OTP ──────────────────────────────────────────────
  describe('requestMobileOTP', () => {
    it('should send OTP for a valid active mobile user', async () => {
      mockUserRepo.findByMobile.mockResolvedValue({
        id: 1, email: 'test@example.com', mobile: '9876543210', status: 'active',
      });
      mockUserRepo.setOTP.mockResolvedValue(undefined);

      const result = await AuthService.requestMobileOTP('9876543210');
      expect(result.message).toContain('OTP sent');
      expect(mockUserRepo.setOTP).toHaveBeenCalled();
    });

    it('should throw 404 when mobile not found', async () => {
      mockUserRepo.findByMobile.mockResolvedValue(null);

      await expect(
        AuthService.requestMobileOTP('0000000000')
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('should throw 403 for inactive user', async () => {
      mockUserRepo.findByMobile.mockResolvedValue({
        id: 1, mobile: '9876543210', status: 'blocked',
      });

      await expect(
        AuthService.requestMobileOTP('9876543210')
      ).rejects.toMatchObject({ statusCode: 403 });
    });
  });

  describe('verifyOTP', () => {
    it('should verify valid OTP and return tokens for login', async () => {
      const futureDate = new Date(Date.now() + 600000);
      mockUserRepo.findByEmail.mockResolvedValue({
        id: 1, email: 'test@example.com', status: 'active', role: 'customer',
        otp: { code: '123456', expiresAt: futureDate },
      });
      mockUserRepo.clearOTP.mockResolvedValue(undefined);
      mockUserRepo.updateLastLogin.mockResolvedValue(undefined);
      mockUserRepo.setRefreshToken.mockResolvedValue(undefined);

      const result = await AuthService.verifyOTP({
        email: 'test@example.com', otp: '123456', purpose: 'verify_email_login',
      });

      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });

    it('should throw 400 for invalid OTP', async () => {
      const futureDate = new Date(Date.now() + 600000);
      mockUserRepo.findByEmail.mockResolvedValue({
        id: 1, email: 'test@example.com', status: 'active',
        otp: { code: '123456', expiresAt: futureDate },
      });

      await expect(
        AuthService.verifyOTP({ email: 'test@example.com', otp: '999999', purpose: 'verify_email_login' })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('should throw 400 for expired OTP', async () => {
      const pastDate = new Date(Date.now() - 60000);
      mockUserRepo.findByEmail.mockResolvedValue({
        id: 1, email: 'test@example.com', status: 'active',
        otp: { code: '123456', expiresAt: pastDate },
      });

      await expect(
        AuthService.verifyOTP({ email: 'test@example.com', otp: '123456', purpose: 'verify_email_login' })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  // ─── Forgot / Reset Password ──────────────────────────
  describe('forgotPassword', () => {
    it('should return success message even if email not found (no info leak)', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);

      const result = await AuthService.forgotPassword('nobody@example.com');
      expect(result.message).toContain('If an account exists');
    });

    it('should set OTP and send email when email exists', async () => {
      mockUserRepo.findByEmail.mockResolvedValue({ id: 1, email: 'test@example.com' });
      mockUserRepo.setOTP.mockResolvedValue(undefined);

      const result = await AuthService.forgotPassword('test@example.com');
      expect(result.message).toContain('If an account exists');
      expect(mockUserRepo.setOTP).toHaveBeenCalled();
    });
  });

  // ─── Token Refresh ────────────────────────────────────
  describe('refreshToken', () => {
    it('should throw 401 when no refresh token provided', async () => {
      await expect(
        AuthService.refreshToken(null)
      ).rejects.toMatchObject({ statusCode: 401 });
    });

    it('should throw 401 for invalid refresh token', async () => {
      await expect(
        AuthService.refreshToken('invalid.token')
      ).rejects.toMatchObject({ statusCode: 401 });
    });
  });

  // ─── Logout ───────────────────────────────────────────
  describe('logout', () => {
    it('should clear refresh token', async () => {
      mockUserRepo.clearRefreshToken.mockResolvedValue(undefined);

      const result = await AuthService.logout(1);
      expect(result.message).toBe('Logged out successfully');
      expect(mockUserRepo.clearRefreshToken).toHaveBeenCalledWith(1);
    });
  });
});
