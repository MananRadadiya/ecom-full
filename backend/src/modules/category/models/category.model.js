/**
 * Category Repository
 */
const pool = require('../../../common/config/db.config');

class CategoryRepository {

  // Create a new category
  async create(data) {
    const [result] = await pool.query(
      `INSERT INTO categories (name, slug, description, image, banner, icon, parent_id, is_active, is_featured, sort_order, meta_title, meta_description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.name, data.slug, data.description || null,
        data.image || null, data.banner || null, data.icon || null,
        data.parent || data.parent_id || null,
        data.isActive !== undefined ? (data.isActive ? 1 : 0) : 1,
        data.isFeatured ? 1 : 0,
        data.sortOrder || 0,
        data.metaTitle || null, data.metaDescription || null,
      ]
    );
    return this.findById(result.insertId);
  }

  // Find a category by its ID
  async findById(id) {
    const [rows] = await pool.query(
      `SELECT c.*, p.name AS parent_name, p.slug AS parent_slug
       FROM categories c
       LEFT JOIN categories p ON c.parent_id = p.id
       WHERE c.id = ?`,
      [id]
    );
    if (!rows[0]) return null;

    const cat = rows[0];
    // Shape the parent object 
    if (cat.parent_id) {
      cat.parent = { id: cat.parent_id, name: cat.parent_name, slug: cat.parent_slug };
    } else {
      cat.parent = null;
    }
    delete cat.parent_name;
    delete cat.parent_slug;
    return cat;
  }

  // Find a category by its slug
  async findBySlug(slug) {
    const [rows] = await pool.query('SELECT * FROM categories WHERE slug = ?', [slug]);
    return rows[0] || null;
  }

  // Find all categories with optional filtering
  async findAll(filter = {}, options = {}) {
    let where = '1=1';
    const params = [];

    if (filter.isActive !== undefined) {
      where += ' AND c.is_active = ?';
      params.push(filter.isActive ? 1 : 0);
    }

    // Join with parent to populate parent name/slug
    const [categories] = await pool.query(
      `SELECT c.*, p.name AS parent_name, p.slug AS parent_slug
       FROM categories c
       LEFT JOIN categories p ON c.parent_id = p.id
       WHERE ${where}
       ORDER BY c.sort_order ASC, c.name ASC`,
      params
    );

    // Attach product count for each category
    for (const cat of categories) {
      const [countResult] = await pool.query(
        'SELECT COUNT(*) as cnt FROM products WHERE category_id = ?',
        [cat.id]
      );
      cat.productCount = countResult[0].cnt;

      // Shape parent
      if (cat.parent_id) {
        cat.parent = { id: cat.parent_id, name: cat.parent_name, slug: cat.parent_slug };
      } else {
        cat.parent = null;
      }
      delete cat.parent_name;
      delete cat.parent_slug;
    }

    return categories;
  }

  // Find all root categories (categories without a parent)
  async findRoots() {
    const [rows] = await pool.query(
      'SELECT * FROM categories WHERE parent_id IS NULL AND is_active = 1 ORDER BY sort_order ASC, name ASC'
    );
    return rows;
  }

  // Find all child categories for a given parent ID
  async findChildren(parentId) {
    const [rows] = await pool.query(
      'SELECT * FROM categories WHERE parent_id = ? AND is_active = 1 ORDER BY sort_order ASC',
      [parentId]
    );
    return rows;
  }

  // Find featured categories
  async findFeatured() {
    const [rows] = await pool.query(
      'SELECT * FROM categories WHERE is_active = 1 AND is_featured = 1 ORDER BY sort_order ASC LIMIT 12'
    );
    return rows;
  }

  // Update a category by its ID
  async updateById(id, data) {
    // Map camelCase to snake_case
    const columnMap = {
      name: 'name', slug: 'slug', description: 'description',
      image: 'image', banner: 'banner', icon: 'icon',
      parent: 'parent_id', parent_id: 'parent_id',
      isActive: 'is_active', isFeatured: 'is_featured',
      sortOrder: 'sort_order',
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
      `UPDATE categories SET ${setClauses} WHERE id = ?`,
      [...Object.values(sqlFields), id]
    );

    return this.findById(id);
  }

  // Delete a category by its ID
  async deleteById(id) {
    const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  // Count the number of categories matching a filter
  async count(filter = {}) {
    let where = '1=1';
    const params = [];
    if (filter.isActive !== undefined) {
      where += ' AND is_active = ?';
      params.push(filter.isActive ? 1 : 0);
    }
    const [rows] = await pool.query(`SELECT COUNT(*) as cnt FROM categories WHERE ${where}`, params);
    return rows[0].cnt;
  }

  // Find all categories and include their product count
  async findWithProductCount() {
    const [rows] = await pool.query(`
      SELECT c.*, COUNT(p.id) as productCount
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.name ASC
    `);
    return rows;
  }
}

module.exports = new CategoryRepository();
