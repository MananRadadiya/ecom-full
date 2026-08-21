/**
 * User Repository 
 */
const pool = require('../../../common/config/db.config');
const { ROLES } = require('../../../common/constants');
const bcrypt = require('bcryptjs');

class UserRepository {

  // Determine the appropriate profile table based on user role
  _getProfileTable(role) {
    if (role === ROLES.CUSTOMER) return 'customers';
    if (role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN) return 'admin_profiles';
    if (role === ROLES.DELIVERY_PARTNER) return 'drivers';
    return null;
  }

  // Attach role-specific profile data to a user object
  async _attachProfileData(user, includeSecrets = false) {
    if (!user) return null;
    const table = this._getProfileTable(user.role);
    if (!table) return user;

    let selectFields = 'id, user_id, mobile, avatar, name, email';
    if (includeSecrets) {
      selectFields += ', refresh_token, otp_code, otp_expires_at, otp_purpose';
    }

    const [rows] = await pool.query(
      `SELECT ${selectFields} FROM ${table} WHERE user_id = ?`,
      [user.id]
    );

    const profile = rows[0];
    if (profile) {
      user.mobile = profile.mobile;
      user.avatar = profile.avatar;
      user.profile_id = profile.id; // useful for address queries
      if (includeSecrets) {
        user.refresh_token = profile.refresh_token;
        user.otp = {
          code: profile.otp_code,
          expiresAt: profile.otp_expires_at,
          purpose: profile.otp_purpose,
        };
      }
    }
    return user;
  }

  // Create a new user with hashed password
  async create(data) {
    // Hash password before insert
    const hashedPassword = await bcrypt.hash(data.password, 12);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password, role, status, mobile) VALUES (?, ?, ?, ?, ?, ?)',
      [data.name, data.email.toLowerCase(), hashedPassword, data.role || 'customer', data.status || 'pending', data.mobile || null]
    );
    // Return the created user
    return this.findById(result.insertId);
  }

  // Find a user by their ID
  async findById(id) {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, status, mobile, admin_role_id, password_changed_at, created_at, updated_at FROM users WHERE id = ?',
      [id]
    );
    return this._attachProfileData(rows[0]);
  }

  // Update a user's status
  async updateStatus(id, status) {
    await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, id]);
  }

  // Find a user by their email address
  async findByEmail(email, includePassword = false) {
    const fields = includePassword
      ? 'id, name, email, password, role, status, mobile, admin_role_id, password_changed_at, created_at, updated_at'
      : 'id, name, email, role, status, mobile, admin_role_id, password_changed_at, created_at, updated_at';

    const [rows] = await pool.query(
      `SELECT ${fields} FROM users WHERE email = ?`,
      [email.toLowerCase()]
    ); 
    return this._attachProfileData(rows[0], includePassword);
  }
                                                                                      
  // Find a user by their mobile number
  async findByMobile(mobile, includeOtp = false) {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, status, mobile, admin_role_id, created_at, updated_at FROM users WHERE mobile = ?',
      [mobile]
    );
    return this._attachProfileData(rows[0], includeOtp);
  }

  // Find a user by ID and include their password
  async findByIdWithPassword(id) {
    const [rows] = await pool.query(
      'SELECT id, name, email, password, role, status, mobile, admin_role_id, password_changed_at, created_at, updated_at FROM users WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  }

  // Find a user by ID and include their refresh token
  async findByIdWithRefreshToken(id) {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, status, mobile, admin_role_id, created_at, updated_at FROM users WHERE id = ?',
      [id]
    );
    const user = rows[0];
    if (!user) return null;

    const table = this._getProfileTable(user.role);
    if (table) {
      const [profileRows] = await pool.query(
        `SELECT refresh_token FROM ${table} WHERE user_id = ?`,
        [id]
      );
      if (profileRows[0]) user.refresh_token = profileRows[0].refresh_token;
    }
    return user;
  }

  // Update user details and sync with their specific profile table
  async updateById(id, data) {
    // Separate user-table fields from profile-table fields
    const userKeys = ['name', 'email', 'password', 'role', 'status', 'mobile'];
    const syncedKeys = ['name', 'email', 'mobile'];
    const userFields = {};
    const profileFields = {};

    for (const key of Object.keys(data)) {
      if (userKeys.includes(key)) {
        userFields[key] = data[key];
      }
      if (!userKeys.includes(key) || syncedKeys.includes(key)) {
        profileFields[key] = data[key];
      }
    }

    // Fetch user to know role
    const [userRows] = await pool.query('SELECT id, role FROM users WHERE id = ?', [id]);
    const user = userRows[0];
    if (!user) return null;

    // Update users table
    if (Object.keys(userFields).length > 0) {
      const setClauses = Object.keys(userFields).map((k) => `${k} = ?`).join(', ');
      await pool.query(
        `UPDATE users SET ${setClauses} WHERE id = ?`,
        [...Object.values(userFields), id]
      );
    }

    // Update profile table
    if (Object.keys(profileFields).length > 0) {
      const table = this._getProfileTable(user.role);
      if (table) {
        const columnMap = {
          name: 'name', email: 'email', mobile: 'mobile', avatar: 'avatar',
          emailVerified: 'email_verified', mobileVerified: 'mobile_verified',
          termsAccepted: 'terms_accepted', termsAcceptedAt: 'terms_accepted_at',
        };
        const sqlFields = {};
        for (const [key, val] of Object.entries(profileFields)) {
          const col = columnMap[key] || key;
          sqlFields[col] = val;
        }
        const setClauses = Object.keys(sqlFields).map((k) => `${k} = ?`).join(', ');
        await pool.query(
          `UPDATE ${table} SET ${setClauses} WHERE user_id = ?`,
          [...Object.values(sqlFields), id]
        );
      }
    }

    return this.findById(id);
  }

  // Set a refresh token for a user
  async setRefreshToken(id, token) {
    const user = await this.findById(id);
    const table = this._getProfileTable(user.role);
    await pool.query(`UPDATE ${table} SET refresh_token = ? WHERE user_id = ?`, [token, id]);
  }

  // Clear a user's refresh token
  async clearRefreshToken(id) {
    const user = await this.findById(id);
    const table = this._getProfileTable(user.role);
    await pool.query(`UPDATE ${table} SET refresh_token = NULL WHERE user_id = ?`, [id]);
  }

  // Save an OTP for a user
  async setOTP(id, otp) {
    const user = await this.findById(id);
    const table = this._getProfileTable(user.role);
    await pool.query(
      `UPDATE ${table} SET otp_code = ?, otp_expires_at = ?, otp_purpose = ? WHERE user_id = ?`,
      [otp.code, otp.expiresAt, otp.purpose, id]
    );
  }

  // Clear a user's OTP
  async clearOTP(id) {
    const user = await this.findById(id);
    const table = this._getProfileTable(user.role);
    await pool.query(
      `UPDATE ${table} SET otp_code = NULL, otp_expires_at = NULL, otp_purpose = NULL WHERE user_id = ?`,
      [id]
    );
  }

  // Mark a user's email as verified
  async setEmailVerified(id) {
    const user = await this.findById(id);
    const table = this._getProfileTable(user.role);
    await pool.query(`UPDATE ${table} SET email_verified = 1 WHERE user_id = ?`, [id]);
  }

  // Mark a user's mobile number as verified
  async setMobileVerified(id) {
    const user = await this.findById(id);
    const table = this._getProfileTable(user.role);
    await pool.query(`UPDATE ${table} SET mobile_verified = 1 WHERE user_id = ?`, [id]);
  }

  // Update a user's last login timestamp
  async updateLastLogin(id) {
    const user = await this.findById(id);
    const table = this._getProfileTable(user.role);
    await pool.query(`UPDATE ${table} SET last_login = NOW() WHERE user_id = ?`, [id]);
  }

  // Retrieve a user's notification preferences
  async getNotificationPrefs(userId) {
    const user = await this.findById(userId);
    if (!user) return null;
    const table = this._getProfileTable(user.role);
    const [rows] = await pool.query(
      `SELECT notification_prefs FROM ${table} WHERE user_id = ?`,
      [userId]
    );
    return rows[0]?.notification_prefs || { email: true, sms: true, push: true };
  }

  // Update a user's notification preferences
  async updateNotificationPrefs(userId, prefs) {
    const user = await this.findById(userId);
    if (!user) return null;
    const table = this._getProfileTable(user.role);

    // Merge with existing prefs
    const current = await this.getNotificationPrefs(userId);
    const merged = { ...current, ...prefs };

    await pool.query(
      `UPDATE ${table} SET notification_prefs = ? WHERE user_id = ?`, 
      [JSON.stringify(merged), userId]
    );
    return merged;
  }

  // Get the customer ID associated with a user ID
  async _getCustomerId(userId) {
    const [rows] = await pool.query('SELECT id FROM customers WHERE user_id = ?', [userId]);
    return rows[0]?.id || null;
  }

  // Add a new address for a customer
  async addAddress(userId, address) {
    const customerId = await this._getCustomerId(userId);
    if (!customerId) throw new Error('Customer profile not found');

    // If setting as default, clear other defaults first
    if (address.isDefault) {
      await pool.query('UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?', [customerId]);
    }

    const [result] = await pool.query(
      `INSERT INTO customer_addresses (customer_id, type, name, mobile, address_line1, address_line2, city, state, pincode, landmark, is_default, lat, lng)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customerId, address.type || 'home', address.name, address.mobile,
        address.addressLine1, address.addressLine2 || null,
        address.city, address.state, address.pincode, address.landmark || null,
        address.isDefault ? 1 : 0, address.lat || null, address.lng || null,
      ]
    );

    // Return all addresses
    const [addresses] = await pool.query(
      'SELECT * FROM customer_addresses WHERE customer_id = ?', [customerId]
    );
    return addresses;
  }

  // Update an existing address for a customer
  async updateAddress(userId, addressId, data) {
    const customerId = await this._getCustomerId(userId);
    if (!customerId) return null;

    // Check address belongs to this customer
    const [existing] = await pool.query(
      'SELECT id FROM customer_addresses WHERE id = ? AND customer_id = ?', [addressId, customerId]
    );
    if (!existing[0]) return null;

    if (data.isDefault) {
      await pool.query('UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?', [customerId]);
    }

    const columnMap = {
      type: 'type', name: 'name', mobile: 'mobile',
      addressLine1: 'address_line1', addressLine2: 'address_line2',
      city: 'city', state: 'state', pincode: 'pincode', landmark: 'landmark',
      isDefault: 'is_default', lat: 'lat', lng: 'lng',
    };

    const sqlFields = {};
    for (const [key, val] of Object.entries(data)) {
      const col = columnMap[key];
      if (col) sqlFields[col] = val;
    }

    if (Object.keys(sqlFields).length > 0) {
      const setClauses = Object.keys(sqlFields).map((k) => `${k} = ?`).join(', ');
      await pool.query(
        `UPDATE customer_addresses SET ${setClauses} WHERE id = ?`,
        [...Object.values(sqlFields), addressId]
      );
    }

    const [addresses] = await pool.query(
      'SELECT * FROM customer_addresses WHERE customer_id = ?', [customerId]
    );
    return addresses;
  }

  // Remove an address for a customer
  async removeAddress(userId, addressId) {
    const customerId = await this._getCustomerId(userId);
    if (!customerId) return null;

    const [result] = await pool.query(
      'DELETE FROM customer_addresses WHERE id = ? AND customer_id = ?', [addressId, customerId]
    );
    if (result.affectedRows === 0) return null;

    const [addresses] = await pool.query(
      'SELECT * FROM customer_addresses WHERE customer_id = ?', [customerId]
    );
    return addresses;
  }
  // Find all users with pagination and filtering
  
  // ─── Saved Payments ───────────────────────────────────────
  
  async getSavedPayments(userId) {
    const customerId = await this._getCustomerId(userId);
    if (!customerId) return [];

    const [payments] = await pool.query(
      'SELECT id, type, label, brand, last4, upi_vpa, gateway_token, is_default FROM customer_saved_payments WHERE customer_id = ? ORDER BY is_default DESC, id DESC',
      [customerId]
    );
    return payments;
  }

  async addSavedPayment(userId, paymentData) {
    const customerId = await this._getCustomerId(userId);
    if (!customerId) throw new Error('Customer profile not found');

    if (paymentData.isDefault) {
      await pool.query('UPDATE customer_saved_payments SET is_default = 0 WHERE customer_id = ?', [customerId]);
    }

    await pool.query(
      `INSERT INTO customer_saved_payments (customer_id, type, label, brand, last4, upi_vpa, gateway_token, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customerId, paymentData.type, paymentData.label,
        paymentData.brand || null, paymentData.last4 || null, paymentData.upiVpa || null,
        paymentData.gatewayToken || 'mock_token_' + Date.now(),
        paymentData.isDefault ? 1 : 0
      ]
    );

    return this.getSavedPayments(userId);
  }

  async removeSavedPayment(userId, paymentId) {
    const customerId = await this._getCustomerId(userId);
    if (!customerId) return null;

    const [result] = await pool.query(
      'DELETE FROM customer_saved_payments WHERE id = ? AND customer_id = ?', [paymentId, customerId]
    );
    if (result.affectedRows === 0) return null;

    return this.getSavedPayments(userId);
  }
  // Find all users with pagination and filtering
  async findAll(filter = {}, options = {}) {
    const { offset = 0, limit = 20, orderBy = 'created_at DESC' } = options;

    let where = '1=1';
    const params = [];

    if (filter.role) { where += ' AND role = ?'; params.push(filter.role); }
    if (filter.status) { where += ' AND status = ?'; params.push(filter.status); }
    if (filter.search) {
      where += ' AND (name LIKE ? OR email LIKE ? OR mobile LIKE ?)';
      const s = `%${filter.search}%`;
      params.push(s, s, s);
    }

    const [users] = await pool.query(
      `SELECT id, name, email, role, status, mobile, created_at, updated_at FROM users WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM users WHERE ${where}`,
      params
    );

    return { users, total: countResult[0].total };
  }

  // Count the total number of users by role
  async countByRole(role) {
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM users WHERE role = ?', [role]);
    return rows[0].count;
  }

  // Toggle a user's active/inactive status
  async toggleActive(id) {
    const [rows] = await pool.query('SELECT id, status FROM users WHERE id = ?', [id]);
    if (!rows[0]) return null;

    const newStatus = rows[0].status === 'active' ? 'inactive' : 'active';
    await pool.query('UPDATE users SET status = ? WHERE id = ?', [newStatus, id]);

    return this.findById(id);
  }

  // Toggle a user's blocked status
  async toggleBlocked(id) {
    return this.toggleActive(id);
  }
}

module.exports = new UserRepository();
