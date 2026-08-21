/**
 * Wishlist Repository (MySQL)
 */
const pool = require('../../../common/config/db.config');

class WishlistRepository {
  /**
   * Get all wishlist products for a user with product details.
   */
  async getProducts(userId) {
    const [rows] = await pool.query(
      `SELECT p.id, p.id AS _id, p.name, p.slug, p.thumbnail, p.price, p.mrp,
              p.stock, p.is_active AS isActive, p.average_rating AS averageRating,
              p.has_variants AS hasVariants,
              w.created_at AS addedAt
       FROM wishlists w
       JOIN products p ON w.product_id = p.id
       WHERE w.user_id = ?
       ORDER BY w.created_at DESC`,
      [userId]
    );
    return rows;
  }

  /**
   * Add product to wishlist (IGNORE prevents duplicate errors).
   */
  async add(userId, productId) {
    await pool.query(
      'INSERT IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)',
      [userId, productId]
    );
  }

  /**
   * Remove product from wishlist.
   */
  async remove(userId, productId) {
    await pool.query(
      'DELETE FROM wishlists WHERE user_id = ? AND product_id = ?',
      [userId, productId]
    );
  }

  /**
   * Check if product is in user's wishlist.
   */
  async check(userId, productId) {
    const [rows] = await pool.query(
      'SELECT 1 FROM wishlists WHERE user_id = ? AND product_id = ? LIMIT 1',
      [userId, productId]
    );
    return rows.length > 0;
  }
}

module.exports = new WishlistRepository();
