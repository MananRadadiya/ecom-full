/**
 * Offer Model — MySQL
 */
const pool = require('../../../common/config/db.config');
const { resolvePagination, buildPaginationMeta } = require('../../../common/utils/pagination');

class OfferModel {
  _shape(row) {
    if (!row) return null;
    const parse = (v) => { try { return v ? (typeof v === 'string' ? JSON.parse(v) : v) : []; } catch { return []; } };
    return {
      _id: row.id, id: row.id,
      type: row.type,
      title: row.title,
      description: row.description || '',
      image: row.image || null,
      discountType: row.discount_type,
      discountValue: Number(row.discount_value),
      maxDiscount: row.max_discount ? Number(row.max_discount) : null,
      minPurchase: Number(row.min_purchase),
      buyQuantity: row.buy_quantity || null,
      getQuantity: row.get_quantity || null,
      bundleProducts: parse(row.bundle_products),
      applicableProducts: parse(row.applicable_products),
      applicableCategories: parse(row.applicable_categories),
      applicableBrands: parse(row.applicable_brands),
      startDate: row.start_date,
      endDate: row.end_date,
      isActive: !!row.is_active,
      usageLimit: row.usage_limit || null,
      usedCount: Number(row.used_count),
      sortOrder: Number(row.sort_order),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async findActive() {
    const [rows] = await pool.query(
      `SELECT * FROM promotions WHERE requires_code = 0 AND is_active = 1 AND start_date <= NOW() AND end_date >= NOW()
       ORDER BY priority DESC, created_at DESC`
    );
    return rows.map(r => this._shape(r));
  }

  async findAll(query = {}) {
    const { page, limit, offset } = resolvePagination(query);
    const conditions = ['requires_code = 0'];
    const values = [];
    if (query.type) { conditions.push('type = ?'); values.push(query.type); }
    if (query.status === 'active') { conditions.push('is_active = 1'); }
    if (query.status === 'inactive') { conditions.push('is_active = 0'); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT * FROM promotions ${where} ORDER BY sort_order ASC, created_at DESC LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM promotions ${where}`, values);
    return { offers: rows.map(r => this._shape(r)), meta: buildPaginationMeta(total, page, limit) };
  }

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM promotions WHERE id = ? AND requires_code = 0', [id]);
    return this._shape(rows[0]);
  }

  async create(data) {
    const {
      type, title, description = '', image = null, discountType = 'percentage', discountValue = 0, maxDiscount = null,
      minPurchase = 0, buyQuantity = null, getQuantity = null, bundleProducts = [], applicableProducts = [],
      applicableCategories = [], applicableBrands = [], startDate, endDate, isActive = true, usageLimit = null, sortOrder = 0,
    } = data;

    const [result] = await pool.query(
      `INSERT INTO promotions (
         type, title, description, image, discount_type, discount_value, max_discount, min_purchase,
         buy_quantity, get_quantity, bundle_products, applicable_products, applicable_categories, applicable_brands,
         start_date, end_date, is_active, usage_limit, sort_order, requires_code, auto_apply
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1)`,
      [
        type, title, description, image, discountType, discountValue, maxDiscount, minPurchase,
        buyQuantity, getQuantity, JSON.stringify(bundleProducts), JSON.stringify(applicableProducts),
        JSON.stringify(applicableCategories), JSON.stringify(applicableBrands), startDate, endDate,
        isActive ? 1 : 0, usageLimit, sortOrder
      ]
    );
    return this.findById(result.insertId);
  }

  async update(id, data) {
    const updates = [];
    const values = [];
    const strMap = { type: 'type', title: 'title', description: 'description', image: 'image',
      discountType: 'discount_type', startDate: 'start_date', endDate: 'end_date' };
    const numMap = { discountValue: 'discount_value', maxDiscount: 'max_discount',
      minPurchase: 'min_purchase', buyQuantity: 'buy_quantity', getQuantity: 'get_quantity',
      usageLimit: 'usage_limit', sortOrder: 'sort_order' };
    const jsonMap = { bundleProducts: 'bundle_products', applicableProducts: 'applicable_products',
      applicableCategories: 'applicable_categories', applicableBrands: 'applicable_brands' };
    for (const [k, col] of Object.entries(strMap)) {
      if (data[k] !== undefined) { updates.push(`${col} = ?`); values.push(data[k]); }
    }
    for (const [k, col] of Object.entries(numMap)) {
      if (data[k] !== undefined) { updates.push(`${col} = ?`); values.push(data[k]); }
    }
    for (const [k, col] of Object.entries(jsonMap)) {
      if (data[k] !== undefined) { updates.push(`${col} = ?`); values.push(JSON.stringify(data[k])); }
    }
    if (data.isActive !== undefined) { updates.push('is_active = ?'); values.push(data.isActive ? 1 : 0); }
    if (!updates.length) return this.findById(id);

    values.push(id);
    await pool.query(`UPDATE promotions SET ${updates.join(', ')} WHERE id = ? AND requires_code = 0`, values);
    return this.findById(id);
  }

  async toggleActive(id) {
    await pool.query('UPDATE promotions SET is_active = NOT is_active WHERE id = ? AND requires_code = 0', [id]);
    return this.findById(id);
  }

  async delete(id) {
    await pool.query('DELETE FROM promotions WHERE id = ? AND requires_code = 0', [id]);
  }
}

module.exports = new OfferModel();
