const crypto = require('crypto');

/**
 * Generate a random numeric OTP.
 * @param {number} length - OTP length (default: 6)
 * @returns {{ code: string, expiresAt: Date }}
 */
const generateOTP = (length = 6) => {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += crypto.randomInt(0, 10);
  }

  return {
    code,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
  };
};

/**
 * Verify OTP validity.
 * @param {string} inputCode - User-provided OTP
 * @param {string} storedCode - Stored OTP code
 * @param {Date} expiresAt - OTP expiry timestamp
 * @returns {boolean}
 */
const verifyOTP = (inputCode, storedCode, expiresAt) => {
  if (!inputCode || !storedCode || !expiresAt) return false;
  if (new Date() > new Date(expiresAt)) return false;
  const inputStr = String(inputCode);
  const storedStr = String(storedCode);
  if (inputStr.length !== storedStr.length) return false;
  return crypto.timingSafeEqual(Buffer.from(inputStr), Buffer.from(storedStr));
};

module.exports = { generateOTP, verifyOTP };
