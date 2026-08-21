/**
 * Unit tests for JWT utility functions.
 */

// Set env vars before importing the module
process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.NODE_ENV = 'test';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_DOMAIN = 'localhost';

// Must mock db.config before requiring jwt (which requires env.config which needs DB vars)
jest.mock('../../../src/common/config/db.config', () => ({
  query: jest.fn(),
  getConnection: jest.fn(),
  testConnection: jest.fn(),
}));

const {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setAuthCookies,
  clearAuthCookies,
} = require('../../../src/common/utils/jwt');
const jwt = require('jsonwebtoken');

describe('JWT Utility', () => {
  describe('generateAccessToken', () => {
    it('should generate a valid JWT with userId and role', () => {
      const token = generateAccessToken(1, 'customer');
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      expect(decoded.id).toBe(1);
      expect(decoded.role).toBe('customer');
    });

    it('should include expiry in the token', () => {
      const token = generateAccessToken(1, 'admin');
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      expect(decoded.exp).toBeDefined();
      expect(decoded.iat).toBeDefined();
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a refresh token with userId', () => {
      const token = generateRefreshToken(1);
      const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
      expect(decoded.id).toBe(1);
    });

    it('should embed rememberMe=false by default', () => {
      const token = generateRefreshToken(1);
      const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
      expect(decoded.rememberMe).toBe(false);
    });

    it('should embed rememberMe=true when specified', () => {
      const token = generateRefreshToken(1, true);
      const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
      expect(decoded.rememberMe).toBe(true);
    });

    it('should have longer expiry when rememberMe is true', () => {
      const shortToken = generateRefreshToken(1, false);
      const longToken = generateRefreshToken(1, true);
      const shortDecoded = jwt.verify(shortToken, process.env.JWT_REFRESH_SECRET);
      const longDecoded = jwt.verify(longToken, process.env.JWT_REFRESH_SECRET);
      expect(longDecoded.exp - longDecoded.iat).toBeGreaterThan(shortDecoded.exp - shortDecoded.iat);
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify a valid access token', () => {
      const token = generateAccessToken(42, 'admin');
      const decoded = verifyAccessToken(token);
      expect(decoded.id).toBe(42);
      expect(decoded.role).toBe('admin');
    });

    it('should throw for an invalid token', () => {
      expect(() => verifyAccessToken('invalid.token.here')).toThrow();
    });

    it('should throw for a token signed with wrong secret', () => {
      const token = jwt.sign({ id: 1 }, 'wrong_secret', { expiresIn: '1h' });
      expect(() => verifyAccessToken(token)).toThrow();
    });

    it('should throw for an expired token', () => {
      const token = jwt.sign({ id: 1, role: 'customer' }, process.env.JWT_ACCESS_SECRET, { expiresIn: '0s' });
      // Small delay to ensure expiry
      expect(() => verifyAccessToken(token)).toThrow();
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify a valid refresh token', () => {
      const token = generateRefreshToken(42, true);
      const decoded = verifyRefreshToken(token);
      expect(decoded.id).toBe(42);
      expect(decoded.rememberMe).toBe(true);
    });

    it('should throw for an invalid refresh token', () => {
      expect(() => verifyRefreshToken('bad.token')).toThrow();
    });
  });

  describe('setAuthCookies', () => {
    it('should set accessToken, refreshToken, and isLoggedIn cookies', () => {
      const res = {
        cookie: jest.fn(),
      };
      setAuthCookies(res, 'access123', 'refresh456', false);
      expect(res.cookie).toHaveBeenCalledTimes(3);
      
      const calls = res.cookie.mock.calls;
      expect(calls[0][0]).toBe('accessToken');
      expect(calls[0][1]).toBe('access123');
      expect(calls[1][0]).toBe('refreshToken');
      expect(calls[1][1]).toBe('refresh456');
      expect(calls[2][0]).toBe('isLoggedIn');
      expect(calls[2][1]).toBe('1');
    });

    it('should use prefix when provided', () => {
      const res = { cookie: jest.fn() };
      setAuthCookies(res, 'a', 'r', false, 'admin_');
      const names = res.cookie.mock.calls.map(c => c[0]);
      expect(names).toContain('admin_accessToken');
      expect(names).toContain('admin_refreshToken');
      expect(names).toContain('admin_isLoggedIn');
    });

    it('should set httpOnly on access and refresh cookies', () => {
      const res = { cookie: jest.fn() };
      setAuthCookies(res, 'a', 'r', false);
      // accessToken cookie options
      expect(res.cookie.mock.calls[0][2].httpOnly).toBe(true);
      // refreshToken cookie options
      expect(res.cookie.mock.calls[1][2].httpOnly).toBe(true);
    });
  });

  describe('clearAuthCookies', () => {
    it('should clear all auth cookies', () => {
      const res = { clearCookie: jest.fn() };
      clearAuthCookies(res);
      expect(res.clearCookie).toHaveBeenCalledTimes(3);
      const names = res.clearCookie.mock.calls.map(c => c[0]);
      expect(names).toContain('accessToken');
      expect(names).toContain('refreshToken');
      expect(names).toContain('isLoggedIn');
    });

    it('should clear prefixed cookies', () => {
      const res = { clearCookie: jest.fn() };
      clearAuthCookies(res, 'admin_');
      const names = res.clearCookie.mock.calls.map(c => c[0]);
      expect(names).toContain('admin_accessToken');
      expect(names).toContain('admin_refreshToken');
      expect(names).toContain('admin_isLoggedIn');
    });
  });
});
