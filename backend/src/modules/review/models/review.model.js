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

    const conditions = ['r.product_id = ?', "r.status = 'approved'"];
    const values = [productId];

    if (query.rating && Number(query.rating) >= 1 && Number(query.rating) <= 5) {
      conditions.push('r.rating = ?');
      values.push(Number(query.rating));
    }

    let orderBy = 'r.created_at DESC';
    if (query.sort === 'highest') {
      orderBy = 'r.rating DESC, r.created_at DESC';
    } else if (query.sort === 'lowest') {
      orderBy = 'r.rating ASC, r.created_at DESC';
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const [rows] = await pool.query(
      `SELECT r.*, u.name AS user_name, NULL AS user_avatar
       FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       ${where}
       ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM reviews r ${where}`,
      values
    );

    await this._attachImages(rows);
    const shaped = rows.map(r => this._shape(r));

    // Rating breakdown across all approved reviews for this product
    const [breakdown] = await pool.query(
      `SELECT rating, COUNT(*) as count FROM reviews WHERE product_id = ? AND status = 'approved' GROUP BY rating ORDER BY rating DESC`,
      [productId]
    );

    const breakdownMap = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    breakdown.forEach(b => {
      breakdownMap[b.rating] = Number(b.count);
    });

    return {
      reviews: shaped,
      meta: buildPaginationMeta(total, page, limit),
      ratingBreakdown: [5, 4, 3, 2, 1].map(star => ({ _id: star, rating: star, count: breakdownMap[star] || 0 })),
    };
  }

  async getReviewStats() {
    const [rows] = await pool.query(`
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(status = 'pending'), 0) AS pending,
        COALESCE(SUM(status = 'approved'), 0) AS approved,
        COALESCE(SUM(status = 'rejected'), 0) AS rejected,
        COALESCE(ROUND(AVG(CASE WHEN status = 'approved' THEN rating ELSE NULL END), 1), 0.0) AS avgRating,
        COALESCE(ROUND((SUM(status = 'approved') / NULLIF(COUNT(*), 0)) * 100), 0) AS approvedPercent
      FROM reviews
    `);
    const r = rows[0] || {};
    return {
      total: Number(r.total) || 0,
      pending: Number(r.pending) || 0,
      approved: Number(r.approved) || 0,
      rejected: Number(r.rejected) || 0,
      avgRating: (Number(r.avgRating) || 0).toFixed(1),
      approvedPercent: Number(r.approvedPercent) || 0,
    };
  }

  async getAllReviews(query = {}) {
    const { page, limit, offset } = resolvePagination(query);
    const conditions = [];
    const values = [];
    if (query.status) { conditions.push('r.status = ?'); values.push(query.status); }
    if (query.productId) { conditions.push('r.product_id = ?'); values.push(query.productId); }
    if (query.search && query.search.trim()) {
      conditions.push('(u.name LIKE ? OR p.name LIKE ? OR r.comment LIKE ? OR r.title LIKE ?)');
      const s = `%${query.search.trim()}%`;
      values.push(s, s, s, s);
    }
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
    const stats = await this.getReviewStats();

    return {
      reviews: rows.map(r => this._shape(r)),
      meta: {
        ...buildPaginationMeta(total, page, limit),
        stats,
      },
    };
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
