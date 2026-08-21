/**
 * Brand Repository — 
 */
const pool = require('../../../common/config/db.config');

class BrandRepository {

  // Create a new brand
  async create(data) {
    const [result] = await pool.query(
      `INSERT INTO brands (name, slug, description, logo, banner, website, country, is_active, is_featured, meta_title, meta_description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.name, data.slug, data.description || null,
        data.logo || null, data.banner || null, data.website || null, data.country || null,
        data.isActive !== undefined ? (data.isActive ? 1 : 0) : 1,
        data.isFeatured ? 1 : 0,
        data.metaTitle || null, data.metaDescription || null,
      ]
    );
    return this.findById(result.insertId);
  }

  // Find a brand by its ID
  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM brands WHERE id = ?', [id]);
    if (!rows[0]) return null;

    // Attach product count
    const [countResult] = await pool.query(
      'SELECT COUNT(*) as cnt FROM products WHERE brand_id = ?', [id]
    );
    rows[0].productCount = countResult[0].cnt;
    return rows[0];
  }

  // Find a brand by its slug
  async findBySlug(slug) {
    const [rows] = await pool.query('SELECT * FROM brands WHERE slug = ?', [slug]);
    return rows[0] || null;
  }

  // Find all brands with optional filtering and pagination
  async findAll(filter = {}, options = {}) {
    const { offset = 0, limit = 50, orderBy = 'name ASC' } = options;

    let where = '1=1';
    const params = [];

    if (filter.isActive !== undefined) {
      where += ' AND is_active = ?';
      params.push(filter.isActive ? 1 : 0);
    }

    if (filter.search) {
      where += ' AND name LIKE ?';
      params.push(`%${filter.search}%`);
    }

    const [brands] = await pool.query(
      `SELECT * FROM brands WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM brands WHERE ${where}`,
      params
    );

    // Attach product count for each brand
    for (const brand of brands) {
      const [cnt] = await pool.query(
        'SELECT COUNT(*) as cnt FROM products WHERE brand_id = ?', [brand.id]
      );
      brand.productCount = cnt[0].cnt;
    }

    return { brands, total: countResult[0].total };
  }

  // Find all active brands
  async findActive() {
    const [rows] = await pool.query(
      'SELECT * FROM brands WHERE is_active = 1 ORDER BY name ASC'
    );
    return rows;
  }

  // Find featured brands
  async findFeatured() {
    const [rows] = await pool.query(
      'SELECT * FROM brands WHERE is_active = 1 AND is_featured = 1 ORDER BY name ASC LIMIT 12'
    );
    return rows;
  }

  // Update a brand by its ID
  async updateById(id, data) {
    const columnMap = {
      name: 'name', slug: 'slug', description: 'description',
      logo: 'logo', banner: 'banner', website: 'website', country: 'country',
      isActive: 'is_active', isFeatured: 'is_featured',
      metaTitle: 'meta_title', metaDescription: 'meta_description',
    };

    const sqlFields = {};
    for (const [key, val] of Object.entries(data)) {
      const col = columnMap[key];
      if (col) sqlFields[col] = val;
    }

    if (Object.keys(sqlFields).length === 0) return this.findById(id);

    const setClauses = Object.keys(sqlFields).map((k) => `${k} = ?`).join(', ');
    await pool.query(
      `UPDATE brands SET ${setClauses} WHERE id = ?`,
      [...Object.values(sqlFields), id]
    );

    return this.findById(id);
  }

  // Delete a brand by its ID
  async deleteById(id) {
    const [result] = await pool.query('DELETE FROM brands WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  // Count the number of brands matching a filter
  async count(filter = {}) {
    let where = '1=1';
    const params = [];
    if (filter.isActive !== undefined) {
      where += ' AND is_active = ?';
      params.push(filter.isActive ? 1 : 0);
    }
    const [rows] = await pool.query(`SELECT COUNT(*) as cnt FROM brands WHERE ${where}`, params);
    return rows[0].cnt;
  }
}

module.exports = new BrandRepository();
