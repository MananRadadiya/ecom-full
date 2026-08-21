/**
 * Banner Model — MySQL
 */
const pool = require('../../../common/config/db.config');

class BannerModel {
  _shape(row) {
    if (!row) return null;
    return {
      _id: row.id, id: row.id,
      title: row.title,
      subtitle: row.subtitle || '',
      image: row.image,
      imagePublicId: row.image_public_id || null,
      type: row.type,
      link: row.link || '',
      isActive: !!row.is_active,
      sortOrder: Number(row.sort_order),
      startDate: row.start_date,
      endDate: row.end_date,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async findAll(query = {}) {
    const conditions = [];
    const values = [];
    if (query.type) { conditions.push('type = ?'); values.push(query.type); }
    if (query.activeOnly === 'true') {
      conditions.push('is_active = 1');
      conditions.push('(start_date IS NULL OR start_date <= NOW())');
      conditions.push('(end_date IS NULL OR end_date >= NOW())');
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT * FROM banners ${where} ORDER BY sort_order ASC, created_at DESC`, values
    );
    return rows.map(r => this._shape(r));
  }

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM banners WHERE id = ?', [id]);
    return this._shape(rows[0]);
  }

  async getMaxSortOrder(type) {
    const [[{ max }]] = await pool.query(
      'SELECT COALESCE(MAX(sort_order), -1) as max FROM banners WHERE type = ?', [type || 'homepage']
    );
    return Number(max);
  }

  async create(data) {
    const sortOrder = data.sortOrder !== undefined
      ? data.sortOrder
      : (await this.getMaxSortOrder(data.type)) + 1;

    const [result] = await pool.query(
      `INSERT INTO banners (title, subtitle, image, image_public_id, type, link, is_active, sort_order, start_date, end_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.title, data.subtitle || null, data.image, data.imagePublicId || null,
        data.type || 'homepage', data.link || null,
        data.isActive !== false ? 1 : 0, sortOrder,
        data.startDate || null, data.endDate || null,
      ]
    );
    return this.findById(result.insertId);
  }

  async update(id, data) {
    const fields = [];
    const values = [];
    const map = {
      title: 'title', subtitle: 'subtitle', image: 'image',
      imagePublicId: 'image_public_id', type: 'type', link: 'link',
      sortOrder: 'sort_order', startDate: 'start_date', endDate: 'end_date',
    };
    for (const [key, col] of Object.entries(map)) {
      if (data[key] !== undefined) { fields.push(`${col} = ?`); values.push(data[key]); }
    }
    if (data.isActive !== undefined) { fields.push('is_active = ?'); values.push(data.isActive ? 1 : 0); }
    if (fields.length === 0) return this.findById(id);
    values.push(id);
    await pool.query(`UPDATE banners SET ${fields.join(', ')} WHERE id = ?`, values);
    return this.findById(id);
  }

  async toggleActive(id) {
    await pool.query('UPDATE banners SET is_active = NOT is_active WHERE id = ?', [id]);
    return this.findById(id);
  }

  async delete(id) {
    const banner = await this.findById(id);
    await pool.query('DELETE FROM banners WHERE id = ?', [id]);
    return banner;
  }

  async reorder(orderedIds) {
    for (let i = 0; i < orderedIds.length; i++) {
      await pool.query('UPDATE banners SET sort_order = ? WHERE id = ?', [i, orderedIds[i]]);
    }
    return this.findAll();
  }
}

module.exports = new BannerModel();
