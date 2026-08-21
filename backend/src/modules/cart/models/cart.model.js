/**
 * Cart Repository (MySQL)
 */
const pool = require('../../../common/config/db.config');

class CartRepository {
  /**
   * Get or create the user's cart. Returns the cart row.
   */
  async getOrCreateCart(userId) {
    let [rows] = await pool.query('SELECT * FROM carts WHERE user_id = ?', [userId]);
    if (rows.length > 0) return rows[0];

    const [result] = await pool.query(
      'INSERT INTO carts (user_id) VALUES (?)',
      [userId]
    );
    return { id: result.insertId, user_id: userId, coupon_code: null, coupon_discount: 0, applied_offer_id: null };
  }

  /**
   * Set applied offer
   */
  async setAppliedOffer(cartId, offerId) {
    await pool.query('UPDATE carts SET applied_offer_id = ? WHERE id = ?', [offerId, cartId]);
  }

  /**
   * Remove applied offer
   */
  async removeAppliedOffer(cartId) {
    await pool.query('UPDATE carts SET applied_offer_id = NULL WHERE id = ?', [cartId]);
  }

  /**
   * Get cart items. savedForLater=false for active, true for saved.
   */
  async getItems(cartId, savedForLater = false) {
    const [rows] = await pool.query(
      `SELECT ci.*, ci.id AS _id,
              p.thumbnail AS product_thumbnail, p.name AS product_name,
              p.slug AS product_slug, p.stock AS product_stock,
              p.is_active AS product_is_active,
              p.category_id AS product_category_id, p.brand_id AS product_brand_id
       FROM cart_items ci
       JOIN products p ON ci.product_id = p.id
       WHERE ci.cart_id = ? AND ci.is_saved_for_later = ?
       ORDER BY ci.created_at ASC`,
      [cartId, savedForLater ? 1 : 0]
    );
    return rows;
  }

  /**
   * Find an existing cart item by product + variant.
   */
  async findItem(cartId, productId, variantId, savedForLater = false) {
    let query = `SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ? AND is_saved_for_later = ?`;
    const params = [cartId, productId, savedForLater ? 1 : 0];

    if (variantId) {
      query += ' AND variant_id = ?';
      params.push(variantId);
    } else {
      query += ' AND variant_id IS NULL';
    }

    const [rows] = await pool.query(query, params);
    return rows[0] || null;
  }

  /**
   * Find a cart item by its ID.
   */
  async findItemById(itemId) {
    const [rows] = await pool.query('SELECT * FROM cart_items WHERE id = ?', [itemId]);
    return rows[0] || null;
  }

  /**
   * Add a new item to the cart.
   */
  async addItem(cartId, data) {
    const [result] = await pool.query(
      `INSERT INTO cart_items (cart_id, product_id, variant_id, quantity, price, mrp, name, image, variant_name, sku, is_saved_for_later)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cartId, data.productId, data.variantId || null,
        data.quantity, data.price, data.mrp, data.name,
        data.image || null, data.variantName || null, data.sku || null,
        data.savedForLater ? 1 : 0,
      ]
    );
    return result.insertId;
  }

  /**
   * Update item quantity and optionally price/mrp.
   */
  async updateItem(itemId, quantity, price, mrp) {
    let query = 'UPDATE cart_items SET quantity = ?';
    const params = [quantity];
    if (price !== undefined) { query += ', price = ?'; params.push(price); }
    if (mrp !== undefined) { query += ', mrp = ?'; params.push(mrp); }
    query += ' WHERE id = ?';
    params.push(itemId);
    await pool.query(query, params);
  }

  /**
   * Remove a single item.
   */
  async removeItem(itemId) {
    await pool.query('DELETE FROM cart_items WHERE id = ?', [itemId]);
  }

  /**
   * Clear all active cart items (not saved-for-later).
   */
  async clearActiveItems(cartId) {
    await pool.query('DELETE FROM cart_items WHERE cart_id = ? AND is_saved_for_later = 0', [cartId]);
  }

  /**
   * Toggle saved-for-later flag.
   */
  async setSavedForLater(itemId, saved) {
    await pool.query('UPDATE cart_items SET is_saved_for_later = ? WHERE id = ?', [saved ? 1 : 0, itemId]);
  }

  /**
   * Set coupon on cart.
   */
  async setCoupon(cartId, code, discount) {
    await pool.query(
      'UPDATE carts SET coupon_code = ?, coupon_discount = ? WHERE id = ?',
      [code, discount, cartId]
    );
  }

  /**
   * Clear coupon from cart.
   */
  async clearCoupon(cartId) {
    await pool.query(
      'UPDATE carts SET coupon_code = NULL, coupon_discount = 0 WHERE id = ?',
      [cartId]
    );
  }

  /**
   * Get item count for a user's active cart.
   */
  async getItemCount(userId) {
    const [rows] = await pool.query(
      `SELECT COALESCE(SUM(ci.quantity), 0) AS count
       FROM cart_items ci
       JOIN carts c ON ci.cart_id = c.id
       WHERE c.user_id = ? AND ci.is_saved_for_later = 0`,
      [userId]
    );
    return rows[0]?.count || 0;
  }
}

module.exports = new CartRepository();
