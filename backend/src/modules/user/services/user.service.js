/**
 * User Service
 **/
const userRepository = require('../models/user.model');
const pool = require('../../../common/config/db.config');
const { ROLES } = require('../../../common/constants');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const ApiError = require('../../../common/utils/ApiError');
const { resolvePagination, buildPaginationMeta } = require('../../../common/utils/pagination');
const { generateOTP, verifyOTP } = require('../../../common/utils/otp');
const emailService = require('../../../common/services/email.service');

class UserService {
  // ─── Profile Management ─────────────────────────
  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw ApiError.notFound('User not found');
    return user;
  }

  async updateProfile(userId, data) {
    const userDoc = await userRepository.findByIdWithPassword(userId);
    if (!userDoc) throw ApiError.notFound('User not found');

    // Attach profile data so we can check mobile
    await userRepository._attachProfileData(userDoc, true);

    const isEmailChanged = data.email && data.email !== userDoc.email;
    const isMobileChanged = data.mobile && data.mobile !== userDoc.mobile;

    // Password verification for email/mobile changes removed by user request
    if (data.email) {
      const existing = await userRepository.findByEmail(data.email);
      if (existing && existing.id !== userId) throw ApiError.conflict('Email already in use by another account');
    }
    if (data.mobile) {
      const existing = await userRepository.findByMobile(data.mobile);
      if (existing && existing.id !== userId) throw ApiError.conflict('Mobile number already in use by another account');
    }


    if (isMobileChanged) {
      if (data.useOtpForMobile) {
        const otp = generateOTP();
        await userRepository.setOTP(userId, {
          code: otp.code,
          expiresAt: otp.expiresAt,
          purpose: 'verify_mobile_change',
        });
        await emailService.sendOTP(userDoc.email, otp.code, 'verify_mobile_change');
        throw new ApiError(428, 'An OTP has been sent to your email', [{ requiresMobileOtp: true }]);
      } else if (data.otp && userDoc.otp?.purpose === 'verify_mobile_change') {
        const isValid = verifyOTP(data.otp, userDoc.otp?.code, userDoc.otp?.expiresAt);
        if (!isValid) {
          throw ApiError.badRequest('Invalid or expired OTP');
        }
        await userRepository.clearOTP(userId);
      } else if (data.currentPassword) {
        const isMatch = await bcrypt.compare(data.currentPassword, userDoc.password);
        if (!isMatch) {
          throw ApiError.badRequest('Incorrect password');
        }
      } else {
        throw new ApiError(428, 'Verification required to change mobile number', [{ requiresVerification: true }]);
      }
    }

    if (isEmailChanged) {
      if (!data.otp) {
        const otp = generateOTP();
        await userRepository.setOTP(userId, {
          code: otp.code,
          expiresAt: otp.expiresAt,
          purpose: 'verify_new_email',
        });
        await emailService.sendOTP(data.email, otp.code, 'verify_new_email');
        throw new ApiError(428, 'An OTP has been sent to your new email', [{ requiresOtp: true }]);
      } else {
        const isValid = verifyOTP(data.otp, userDoc.otp?.code, userDoc.otp?.expiresAt);
        if (!isValid || userDoc.otp?.purpose !== 'verify_new_email') {
          throw ApiError.badRequest('Invalid or expired OTP');
        }
        await userRepository.clearOTP(userId);
      }
    }

    // Clean up verification fields from payload before updating DB to prevent 'Unknown column' errors
    if (data.otp !== undefined) delete data.otp;
    if (data.currentPassword !== undefined) delete data.currentPassword;
    if (data.useOtpForMobile !== undefined) delete data.useOtpForMobile;

    const user = await userRepository.updateById(userId, data);
    if (!user) throw ApiError.notFound('User not found');
    return user;
  }

  async changePassword(userId, currentPassword, newPassword) {
    const user = await userRepository.findByIdWithPassword(userId);
    if (!user) throw ApiError.notFound('User not found');

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) throw ApiError.badRequest('Current password is incorrect');

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await pool.query(
      'UPDATE users SET password = ?, password_changed_at = NOW() WHERE id = ?',
      [hashedPassword, userId]
    );
    return { message: 'Password changed successfully' };
  }

  // ─── Notification preferences ───────────────────
  async getNotificationPrefs(userId) {
    const prefs = await userRepository.getNotificationPrefs(userId);
    if (!prefs) throw ApiError.notFound('User not found');
    return prefs;
  }

  async updateNotificationPrefs(userId, prefs) {
    const updatedPrefs = await userRepository.updateNotificationPrefs(userId, prefs);
    if (!updatedPrefs) throw ApiError.notFound('User not found');
    return updatedPrefs;
  }

  // ─── Saved payment methods ──────────────────────
  async getSavedPayments(userId) {
    const customerId = await userRepository._getCustomerId(userId);
    if (!customerId) throw ApiError.notFound('Customer not found');
    const [payments] = await pool.query(
      'SELECT * FROM customer_saved_payments WHERE customer_id = ?', [customerId]
    );
    return payments;
  }

  async addSavedPayment(userId, data) {
    const customerId = await userRepository._getCustomerId(userId);
    if (!customerId) throw ApiError.notFound('Customer not found');

    if (data.isDefault) {
      await pool.query(
        'UPDATE customer_saved_payments SET is_default = 0 WHERE customer_id = ?', [customerId]
      );
    }

    await pool.query(
      `INSERT INTO customer_saved_payments (customer_id, type, label, brand, last4, upi_vpa, gateway_token, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [customerId, data.type, data.label, data.brand || null, data.last4 || null, data.upiVpa || null, data.gatewayToken, data.isDefault ? 1 : 0]
    );

    const [payments] = await pool.query(
      'SELECT * FROM customer_saved_payments WHERE customer_id = ?', [customerId]
    );
    return payments;
  }

  async removeSavedPayment(userId, paymentId) {
    const customerId = await userRepository._getCustomerId(userId);
    if (!customerId) throw ApiError.notFound('Customer not found');

    const [result] = await pool.query(
      'DELETE FROM customer_saved_payments WHERE id = ? AND customer_id = ?', [paymentId, customerId]
    );
    if (result.affectedRows === 0) throw ApiError.notFound('Saved payment not found');

    const [payments] = await pool.query(
      'SELECT * FROM customer_saved_payments WHERE customer_id = ?', [customerId]
    );
    return payments;
  }

  // ─── Address Management ─────────────────────────
  async getAddresses(userId) {
    const customerId = await userRepository._getCustomerId(userId);
    if (!customerId) throw ApiError.notFound('Customer not found');
    const [addresses] = await pool.query(
      'SELECT * FROM customer_addresses WHERE customer_id = ?', [customerId]
    );
    return addresses;
  }

  async addAddress(userId, addressData) {
    const existingAddresses = await this.getAddresses(userId);
    if (existingAddresses.length >= 5) {
      throw ApiError.badRequest('Maximum of 5 addresses allowed');
    }
    return userRepository.addAddress(userId, addressData);
  }

  async updateAddress(userId, addressId, addressData) {
    const addresses = await userRepository.updateAddress(userId, addressId, addressData);
    if (!addresses) throw ApiError.notFound('Address not found');
    return addresses;
  }

  async removeAddress(userId, addressId) {
    const addresses = await userRepository.removeAddress(userId, addressId);
    if (!addresses) throw ApiError.notFound('Address not found');
    return addresses;
  }

  // ─── Admin: Customer Management ─────────────────
  async getCustomers(query) {
    const { page, limit, offset } = resolvePagination(query);

    let where = "u.role = 'customer'";
    const params = [];
    if (query.search) {
      where += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.mobile LIKE ?)';
      const s = `%${query.search}%`;
      params.push(s, s, s);
    }
    if (query.status) {
      where += ' AND u.status = ?';
      params.push(query.status);
    }

    const [users] = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.status, u.mobile, u.created_at, u.updated_at,
              c.mobile AS profile_mobile,
              COALESCE(os.order_count, 0) AS order_count,
              COALESCE(os.total_spent, 0) AS total_spent,
              os.last_order_at
       FROM users u
       LEFT JOIN customers c ON c.user_id = u.id
       LEFT JOIN (
         SELECT user_id,
                COUNT(*) AS order_count,
                SUM(total) AS total_spent,
                MAX(created_at) AS last_order_at
         FROM orders
         WHERE status NOT IN ('cancelled','returned','refunded')
         GROUP BY user_id
       ) os ON os.user_id = u.id
       WHERE ${where}
       ORDER BY u.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM users u WHERE ${where}`,
      params
    );

    const customers = users.map(u => ({
      ...u,
      mobile: u.profile_mobile || u.mobile,
      orderCount: u.order_count,
      totalSpent: Number(u.total_spent),
      lastOrderAt: u.last_order_at,
    }));

    return { customers, meta: buildPaginationMeta(countResult[0].total, page, limit) };
  }

  // ─── Admin: Delivery Partners Management ───
  async getDeliveryPartners(query) {
    const { page, limit, offset } = resolvePagination(query);

    let where = "u.role = 'deliveryPartner'";
    const params = [];
    if (query.status) { where += ' AND u.status = ?'; params.push(query.status); }
    if (query.search) {
      where += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.mobile LIKE ?)';
      const s = `%${query.search}%`;
      params.push(s, s, s);
    }

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM users u WHERE ${where}`, params
    );

    const [partners] = await pool.query(
      `SELECT
         u.id, u.name, u.email, u.mobile, u.status, u.created_at,
         d.vehicle_type AS vehicle,
         d.registration_number AS vehicleNumber,
         d.license_number AS licenseNumber,
         d.is_available AS isAvailable,
         d.last_login AS lastActiveAt,
         (SELECT COUNT(*) FROM orders o2
          WHERE o2.delivery_agent = u.name
            AND o2.status = 'delivered') AS totalDeliveries,
         (SELECT o3.order_id FROM orders o3
          WHERE o3.delivery_agent = u.name
            AND o3.status = 'outForDelivery'
          LIMIT 1) AS currentOrder
       FROM users u
       LEFT JOIN drivers d ON d.user_id = u.id
       WHERE ${where}
       ORDER BY u.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return { partners, meta: buildPaginationMeta(total, page, limit) };
  }

  async addDeliveryPartner(data) {
    // Check for existing user
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ? OR mobile = ?',
      [data.email, data.mobile]
    );
    if (existing.length > 0) {
      throw ApiError.badRequest('A user with this email or mobile already exists');
    }

    const password = data.password || crypto.randomBytes(4).toString('hex') + 'A1!';
    const passwordHash = await bcrypt.hash(password, 10);

    const [userResult] = await pool.query(
      'INSERT INTO users (name, email, password, mobile, role, status) VALUES (?, ?, ?, ?, ?, ?)',
      [data.name, data.email, passwordHash, data.mobile, 'deliveryPartner', 'active']
    );

    await pool.query(
      'INSERT INTO drivers (user_id, name, email, mobile, vehicle_type, registration_number) VALUES (?, ?, ?, ?, ?, ?)',
      [userResult.insertId, data.name, data.email, data.mobile, data.vehicle || 'bike', data.vehicleNumber || null]
    );

    return userRepository.findById(userResult.insertId);
  }

  async getCustomerById(id) {
    const user = await userRepository.findById(id);
    if (!user || user.role !== 'customer') throw ApiError.notFound('Customer not found');

    // Attach order stats
    const [[orderStats]] = await pool.query(
      `SELECT COUNT(*) AS order_count,
              COALESCE(SUM(total), 0) AS total_spent,
              MAX(created_at) AS last_order_at
       FROM orders
       WHERE user_id = ? AND status NOT IN ('cancelled','returned','refunded')`,
      [id]
    );
    user.orderCount = orderStats.order_count;
    user.totalSpent = Number(orderStats.total_spent);
    user.lastOrderAt = orderStats.last_order_at;

    // Attach addresses
    const customerId = await userRepository._getCustomerId(id);
    if (customerId) {
      const [addresses] = await pool.query(
        'SELECT * FROM customer_addresses WHERE customer_id = ?', [customerId]
      );
      user.addresses = addresses;
    }

    return user;
  }

  async toggleCustomerActive(id) {
    const user = await userRepository.findById(id);
    if (!user || user.role !== 'customer') throw ApiError.notFound('Customer not found');
    return userRepository.toggleActive(id);
  }

  async toggleCustomerBlocked(id) {
    const user = await userRepository.findById(id);
    if (!user || user.role !== 'customer') throw ApiError.notFound('Customer not found');
    return userRepository.toggleBlocked(id);
  }

  async getCustomerStats() {
    const [rows] = await pool.query(`
      SELECT
        COUNT(*) as total,
        SUM(status = 'active') as active,
        SUM(status = 'inactive') as blocked
      FROM users WHERE role = 'customer'
    `);
    return { total: rows[0].total, active: rows[0].active || 0, blocked: rows[0].blocked || 0 };
  }

  // ─── Delete Account ───────────────────────────────
  async deleteUserAccount(userId) {
    const [rows] = await pool.query('SELECT id, role FROM users WHERE id = ?', [userId]);
    if (!rows[0]) throw ApiError.notFound('User not found');

    // Profile is deleted automatically via ON DELETE CASCADE on user_id FK
    await pool.query('DELETE FROM users WHERE id = ?', [userId]);

    return { message: 'Account deleted successfully' };
  }
}

module.exports = new UserService();
