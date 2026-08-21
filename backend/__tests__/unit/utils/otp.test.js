/**
 * Unit tests for OTP utility functions.
 */
const { generateOTP, verifyOTP } = require('../../../src/common/utils/otp');

describe('OTP Utility', () => {
  describe('generateOTP', () => {
    it('should generate a 6-digit numeric code by default', () => {
      const result = generateOTP();
      expect(result.code).toMatch(/^\d{6}$/);
    });

    it('should generate a code of specified length', () => {
      const result = generateOTP(4);
      expect(result.code).toMatch(/^\d{4}$/);
    });

    it('should return an expiresAt date in the future', () => {
      const result = generateOTP();
      expect(result.expiresAt).toBeInstanceOf(Date);
      expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());
    });

    it('should set expiry ~10 minutes from now', () => {
      const before = Date.now();
      const result = generateOTP();
      const after = Date.now();
      const expectedMin = before + 10 * 60 * 1000;
      const expectedMax = after + 10 * 60 * 1000;
      expect(result.expiresAt.getTime()).toBeGreaterThanOrEqual(expectedMin);
      expect(result.expiresAt.getTime()).toBeLessThanOrEqual(expectedMax);
    });

    it('should generate unique codes on successive calls', () => {
      const codes = new Set();
      for (let i = 0; i < 20; i++) {
        codes.add(generateOTP().code);
      }
      // With 6 digits and 20 calls, collisions are astronomically unlikely
      expect(codes.size).toBeGreaterThan(15);
    });
  });

  describe('verifyOTP', () => {
    it('should return true for a valid matching OTP', () => {
      const otp = generateOTP();
      expect(verifyOTP(otp.code, otp.code, otp.expiresAt)).toBe(true);
    });

    it('should return false for mismatched codes', () => {
      const otp = generateOTP();
      expect(verifyOTP('000000', otp.code, otp.expiresAt)).toBe(false);
    });

    it('should return false for expired OTP', () => {
      const expiredDate = new Date(Date.now() - 60000); // 1 minute ago
      expect(verifyOTP('123456', '123456', expiredDate)).toBe(false);
    });

    it('should return false when inputCode is null/undefined', () => {
      expect(verifyOTP(null, '123456', new Date(Date.now() + 60000))).toBe(false);
      expect(verifyOTP(undefined, '123456', new Date(Date.now() + 60000))).toBe(false);
    });

    it('should return false when storedCode is null/undefined', () => {
      expect(verifyOTP('123456', null, new Date(Date.now() + 60000))).toBe(false);
      expect(verifyOTP('123456', undefined, new Date(Date.now() + 60000))).toBe(false);
    });

    it('should return false when expiresAt is null/undefined', () => {
      expect(verifyOTP('123456', '123456', null)).toBe(false);
      expect(verifyOTP('123456', '123456', undefined)).toBe(false);
    });

    it('should handle string-to-number comparison correctly', () => {
      const future = new Date(Date.now() + 60000);
      expect(verifyOTP(123456, '123456', future)).toBe(true);
      expect(verifyOTP('123456', 123456, future)).toBe(true);
    });
  });
});
