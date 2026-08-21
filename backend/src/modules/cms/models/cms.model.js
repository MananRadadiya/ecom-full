/**
 * CMS Model — MySQL
 */
const pool = require('../../../common/config/db.config');
const { resolvePagination, buildPaginationMeta } = require('../../../common/utils/pagination');

class CmsModel {
  _shape(row) {
    if (!row) return null;
    return {
      _id: row.id, id: row.id,
      title: row.title,
      slug: row.slug,
      content: row.content || '',
      isActive: !!row.is_active,
      metaTitle: row.meta_title || '',
      metaDescription: row.meta_description || '',
      sortOrder: Number(row.sort_order),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async findAll(query = {}) {
    const { page, limit, offset } = resolvePagination(query);
    const conditions = [];
    const values = [];
    if (query.isActive === 'true') { conditions.push('is_active = 1'); }
    if (query.search) { conditions.push('title LIKE ?'); values.push(`%${query.search}%`); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT * FROM cms_pages ${where} ORDER BY sort_order ASC, created_at ASC LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM cms_pages ${where}`, values);
    return { pages: rows.map(r => this._shape(r)), meta: buildPaginationMeta(total, page, limit) };
  }

  async findBySlug(slug) {
    const [rows] = await pool.query('SELECT * FROM cms_pages WHERE slug = ? AND is_active = 1', [slug]);
    return this._shape(rows[0]);
  }

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM cms_pages WHERE id = ?', [id]);
    return this._shape(rows[0]);
  }

  async create(data) {
    const [result] = await pool.query(
      `INSERT INTO cms_pages (title, slug, content, is_active, meta_title, meta_description, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.title, data.slug, data.content || '',
        data.isActive !== false ? 1 : 0,
        data.metaTitle || null, data.metaDescription || null,
        data.sortOrder || 0,
      ]
    );
    return this.findById(result.insertId);
  }

  async update(id, data) {
    const fields = [];
    const values = [];
    const map = {
      title: 'title', slug: 'slug', content: 'content',
      metaTitle: 'meta_title', metaDescription: 'meta_description', sortOrder: 'sort_order',
    };
    for (const [key, col] of Object.entries(map)) {
      if (data[key] !== undefined) { fields.push(`${col} = ?`); values.push(data[key]); }
    }
    if (data.isActive !== undefined) { fields.push('is_active = ?'); values.push(data.isActive ? 1 : 0); }
    if (fields.length === 0) return this.findById(id);
    values.push(id);
    await pool.query(`UPDATE cms_pages SET ${fields.join(', ')} WHERE id = ?`, values);
    return this.findById(id);
  }

  async delete(id) {
    await pool.query('DELETE FROM cms_pages WHERE id = ?', [id]);
  }
}

module.exports = new CmsModel();
