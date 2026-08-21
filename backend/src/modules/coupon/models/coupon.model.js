/**
 * Coupon Model — MySQL
 */
const pool = require('../../../common/config/db.config');
const { resolvePagination, buildPaginationMeta } = require('../../../common/utils/pagination');

class CouponModel {
  _shape(row) {
    if (!row) return null;
    return {
      _id: row.id,
      id: row.id,
      code: row.code,
      description: row.description || '',
      type: row.discount_type,
      value: Number(row.discount_value),
      maxDiscount: row.max_discount ? Number(row.max_discount) : null,
      minOrderAmount: Number(row.min_order_amount),
      maxUsageCount: row.max_usage_count || null,
      usedCount: Number(row.used_count),
      perUserLimit: Number(row.per_user_limit),
      isFirstOrderOnly: !!row.is_first_order_only,
      isActive: !!row.is_active,
      startsAt: row.start_date,
      expiresAt: row.end_date,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async findAll(query = {}) {
    const { page, limit, offset } = resolvePagination(query);
    const conditions = ['requires_code = 1'];
    const values = [];

    if (query.status === 'active') {
      conditions.push('is_active = 1 AND end_date > NOW()');
    } else if (query.status === 'expired') {
      conditions.push('end_date <= NOW()');
    } else if (query.status === 'inactive') {
      conditions.push('is_active = 0');
    }
    if (query.search) {
      conditions.push('code LIKE ?');
      values.push(`%${query.search}%`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT * FROM promotions ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM promotions ${where}`, values
    );
    return { coupons: rows.map(r => this._shape(r)), meta: buildPaginationMeta(total, page, limit) };
  }

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM promotions WHERE id = ? AND requires_code = 1', [id]);
    return this._shape(rows[0]);
  }

  async findByCode(code) {
    const [rows] = await pool.query('SELECT * FROM promotions WHERE code = ? AND requires_code = 1', [code.toUpperCase()]);
    return this._shape(rows[0]);
  }

  async create(data) {
    const { code, description, type, value, maxDiscount, minOrderAmount, maxUsageCount, perUserLimit, isFirstOrderOnly, isActive, startsAt, expiresAt } = data;
    const [result] = await pool.query(
      `INSERT INTO promotions (
         type, requires_code, code, description, discount_type, discount_value, max_discount, 
         min_purchase, usage_limit, per_user_limit, is_first_order_only, is_active, 
         start_date, end_date, title, auto_apply, stackable, priority
       )
       VALUES ('festival', 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 10)`,
      [
        code.toUpperCase().trim(), description || null, type === 'freeDelivery' ? 'freeDelivery' : type,
        value || 0, maxDiscount || null, minOrderAmount || 0,
        maxUsageCount || null, perUserLimit || 1,
        isFirstOrderOnly ? 1 : 0, isActive !== false ? 1 : 0,
        startsAt || new Date(), expiresAt || null,
        `Coupon: ${code.toUpperCase().trim()}`
      ]
    );
    return this.findById(result.insertId);
  }

  async update(id, data) {
    const updates = [];
    const values = [];
    
    const strMap = { code: 'code', description: 'description', type: 'discount_type', startsAt: 'start_date', expiresAt: 'end_date' };
    const numMap = { value: 'discount_value', maxDiscount: 'max_discount', minOrderAmount: 'min_purchase', maxUsageCount: 'usage_limit', perUserLimit: 'per_user_limit' };
    
    for (const [k, col] of Object.entries(strMap)) {
      if (data[k] !== undefined) {
        let val = data[k];
        if (k === 'code') val = val.toUpperCase().trim();
        else if (k === 'type' && val === 'freeDelivery') val = 'freeDelivery';
        updates.push(`${col} = ?`); values.push(val);
        if (k === 'code') { updates.push('title = ?'); values.push(`Coupon: ${val}`); }
      }
    }
    
    for (const [k, col] of Object.entries(numMap)) {
      if (data[k] !== undefined) {
        updates.push(`${col} = ?`); values.push(data[k]);
      }
    }

    if (data.isFirstOrderOnly !== undefined) { updates.push('is_first_order_only = ?'); values.push(data.isFirstOrderOnly ? 1 : 0); }
    if (data.isActive !== undefined) { updates.push('is_active = ?'); values.push(data.isActive ? 1 : 0); }

    if (updates.length === 0) return this.findById(id);
    values.push(id);
    await pool.query(`UPDATE promotions SET ${updates.join(', ')} WHERE id = ? AND requires_code = 1`, values);
    return this.findById(id);
  }

  async toggleActive(id) {
    await pool.query('UPDATE promotions SET is_active = NOT is_active WHERE id = ? AND requires_code = 1', [id]);
    return this.findById(id);
  }

  async delete(id) {
    await pool.query('DELETE FROM promotions WHERE id = ? AND requires_code = 1', [id]);
  }

  async getUserUsageCount(couponId, userId) {
    const [[{ cnt }]] = await pool.query(
      'SELECT COUNT(*) as cnt FROM promotion_usage WHERE promotion_id = ? AND user_id = ?',
      [couponId, userId]
    );
    return cnt;
  }

  async recordUsage(couponId, userId, orderId) {
    await pool.query(
      'INSERT INTO promotion_usage (promotion_id, user_id, order_id) VALUES (?, ?, ?)',
      [couponId, userId, orderId || null]
    );
    await pool.query('UPDATE promotions SET used_count = used_count + 1 WHERE id = ?', [couponId]);
  }
}

module.exports = new CouponModel();
