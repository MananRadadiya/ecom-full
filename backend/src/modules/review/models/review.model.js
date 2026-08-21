/**
 * Review Model — MySQL
 */
const pool = require('../../../common/config/db.config');
const { resolvePagination, buildPaginationMeta } = require('../../../common/utils/pagination');

class ReviewModel {
  _shape(row) {
    if (!row) return null;
    return {
      _id: row.id,
      id: row.id,
      product: row.product_id ? {
        _id: row.product_id, id: row.product_id,
        name: row.product_name, slug: row.product_slug, thumbnail: row.product_thumbnail,
      } : row.product_id,
      user: row.user_id ? {
        _id: row.user_id, id: row.user_id,
        name: row.user_name, email: row.user_email, avatar: row.user_avatar || null,
      } : row.user_id,
      orderId: row.order_id,
      rating: Number(row.rating),
      title: row.title || '',
      comment: row.comment || '',
      images: row._images || [],
      status: row.status,
      isVerifiedPurchase: !!row.is_verified_purchase,
      helpfulVotes: Number(row.helpful_votes),
      adminReply: row.admin_reply ? {
        message: row.admin_reply,
        repliedAt: row.admin_reply_at,
        repliedBy: row.admin_replied_by,
      } : null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async _attachImages(reviews) {
    if (!reviews.length) return reviews;
    const ids = reviews.map(r => r.id);
    const [imgs] = await pool.query(
      `SELECT * FROM review_images WHERE review_id IN (?) ORDER BY sort_order`, [ids]
    );
    const imgMap = {};
    imgs.forEach(img => {
      if (!imgMap[img.review_id]) imgMap[img.review_id] = [];
      imgMap[img.review_id].push(img.url);
    });
    return reviews.map(r => { r._images = imgMap[r.id] || []; return r; });
  }

  async getProductReviews(productId, query = {}) {
    const { page, limit, offset } = resolvePagination(query);
    const [rows] = await pool.query(
      `SELECT r.*, u.name AS user_name, u.avatar AS user_avatar
       FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE r.product_id = ? AND r.status = 'approved'
       ORDER BY r.created_at DESC LIMIT ? OFFSET ?`,
      [productId, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM reviews WHERE product_id = ? AND status = 'approved'`, [productId]
    );
    await this._attachImages(rows);
    const shaped = rows.map(r => this._shape(r));

    // Rating breakdown
    const [breakdown] = await pool.query(
      `SELECT rating, COUNT(*) as count FROM reviews WHERE product_id = ? AND status = 'approved' GROUP BY rating ORDER BY rating DESC`,
      [productId]
    );
    return {
      reviews: shaped,
      meta: buildPaginationMeta(total, page, limit),
      ratingBreakdown: breakdown.map(b => ({ _id: b.rating, count: Number(b.count) })),
    };
  }

  async getAllReviews(query = {}) {
    const { page, limit, offset } = resolvePagination(query);
    const conditions = [];
    const values = [];
    if (query.status) { conditions.push('r.status = ?'); values.push(query.status); }
    if (query.productId) { conditions.push('r.product_id = ?'); values.push(query.productId); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT r.*, u.name AS user_name, u.email AS user_email,
              p.name AS product_name, p.slug AS product_slug, p.thumbnail AS product_thumbnail
       FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN products p ON r.product_id = p.id
       ${where} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM reviews r ${where}`, values
    );
    await this._attachImages(rows);
    return { reviews: rows.map(r => this._shape(r)), meta: buildPaginationMeta(total, page, limit) };
  }

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT r.*, u.name AS user_name FROM reviews r LEFT JOIN users u ON r.user_id = u.id WHERE r.id = ?`, [id]
    );
    if (!rows[0]) return null;
    await this._attachImages([rows[0]]);
    return this._shape(rows[0]);
  }

  async findByProductAndUser(productId, userId) {
    const [rows] = await pool.query(
      'SELECT * FROM reviews WHERE product_id = ? AND user_id = ?', [productId, userId]
    );
    return rows[0] ? this._shape(rows[0]) : null;
  }

  async create(data) {
    const [result] = await pool.query(
      `INSERT INTO reviews (product_id, user_id, order_id, rating, title, comment, status, is_verified_purchase)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.productId, data.userId, data.orderId || null, data.rating,
       data.title || null, data.comment || null, data.status || 'pending', data.isVerifiedPurchase ? 1 : 0]
    );
    const reviewId = result.insertId;
    if (data.images?.length) {
      for (let i = 0; i < data.images.length; i++) {
        await pool.query('INSERT INTO review_images (review_id, url, sort_order) VALUES (?, ?, ?)',
          [reviewId, data.images[i], i]);
      }
    }
    return this.findById(reviewId);
  }

  async updateStatus(id, status, adminReply, adminId) {
    const updates = ['status = ?'];
    const values = [status];
    if (adminReply) {
      updates.push('admin_reply = ?', 'admin_reply_at = NOW()', 'admin_replied_by = ?');
      values.push(adminReply, adminId || null);
    }
    values.push(id);
    await pool.query(`UPDATE reviews SET ${updates.join(', ')} WHERE id = ?`, values);
    return this.findById(id);
  }

  async update(id, data) {
    const fields = [];
    const values = [];
    if (data.rating !== undefined) { fields.push('rating = ?'); values.push(data.rating); }
    if (data.title !== undefined) { fields.push('title = ?'); values.push(data.title); }
    if (data.comment !== undefined) { fields.push('comment = ?'); values.push(data.comment); }
    if (fields.length > 0) { values.push(id); await pool.query(`UPDATE reviews SET ${fields.join(', ')} WHERE id = ?`, values); }
    if (data.images !== undefined) {
      await pool.query('DELETE FROM review_images WHERE review_id = ?', [id]);
      for (let i = 0; i < data.images.length; i++) {
        await pool.query('INSERT INTO review_images (review_id, url, sort_order) VALUES (?, ?, ?)', [id, data.images[i], i]);
      }
    }
    return this.findById(id);
  }

  async delete(id) {
    await pool.query('DELETE FROM reviews WHERE id = ?', [id]);
  }

  async toggleHelpful(reviewId, userId) {
    const [rows] = await pool.query(
      'SELECT 1 FROM review_helpful_votes WHERE review_id = ? AND user_id = ?', [reviewId, userId]
    );
    if (rows.length > 0) {
      await pool.query('DELETE FROM review_helpful_votes WHERE review_id = ? AND user_id = ?', [reviewId, userId]);
      await pool.query('UPDATE reviews SET helpful_votes = GREATEST(0, helpful_votes - 1) WHERE id = ?', [reviewId]);
    } else {
      await pool.query('INSERT INTO review_helpful_votes (review_id, user_id) VALUES (?, ?)', [reviewId, userId]);
      await pool.query('UPDATE reviews SET helpful_votes = helpful_votes + 1 WHERE id = ?', [reviewId]);
    }
    return this.findById(reviewId);
  }

  async updateProductRating(productId) {
    const [[stats]] = await pool.query(
      `SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM reviews WHERE product_id = ? AND status = 'approved'`,
      [productId]
    );
    const avg = stats.avg_rating ? Math.round(Number(stats.avg_rating) * 10) / 10 : 0;
    const count = Number(stats.cnt) || 0;
    await pool.query('UPDATE products SET average_rating = ?, total_reviews = ? WHERE id = ?', [avg, count, productId]);
  }
}

module.exports = new ReviewModel();
