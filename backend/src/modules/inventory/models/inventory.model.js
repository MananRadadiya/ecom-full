/**
 * Inventory Repository (MySQL)
 */
const pool = require('../../../common/config/db.config');

class InventoryRepository {
  /**
   * Get current stock for a product or variant.
   */
  async getCurrentStock(productId, variantId, conn = null) {
    if (variantId) {
      const [rows] = await (conn || pool).query(
        'SELECT stock FROM product_variants WHERE id = ? AND product_id = ?',
        [variantId, productId]
      );
      if (!rows.length) return null;
      return rows[0].stock;
    }
    const [rows] = await (conn || pool).query('SELECT stock FROM products WHERE id = ?', [productId]);
    if (!rows.length) return null;
    return rows[0].stock;
  }

  /**
   * Atomically update stock with a signed delta.
   * For decrements, guards against negative stock.
   * Returns the new stock value.
   */
  async updateStock(productId, variantId, delta, conn = null) {
    if (variantId) {
      if (delta < 0) {
        const [result] = await (conn || pool).query(
          'UPDATE product_variants SET stock = stock + ? WHERE id = ? AND product_id = ? AND stock >= ?',
          [delta, variantId, productId, Math.abs(delta)]
        );
        if (result.affectedRows === 0) return null; // insufficient stock
      } else {
        await (conn || pool).query(
          'UPDATE product_variants SET stock = stock + ? WHERE id = ? AND product_id = ?',
          [delta, variantId, productId]
        );
      }
      // Keep parent product stock in sync with sum of variants
      await (conn || pool).query(
        'UPDATE products SET stock = (SELECT COALESCE(SUM(stock), 0) FROM product_variants WHERE product_id = ?) WHERE id = ?',
        [productId, productId]
      );
      const [rows] = await (conn || pool).query(
        'SELECT stock FROM product_variants WHERE id = ? AND product_id = ?',
        [variantId, productId]
      );
      return rows[0]?.stock ?? null;
    }

    // Product-level stock
    if (delta < 0) {
      const [result] = await (conn || pool).query(
        'UPDATE products SET stock = stock + ? WHERE id = ? AND stock >= ?',
        [delta, productId, Math.abs(delta)]
      );
      if (result.affectedRows === 0) return null;
    } else {
      await (conn || pool).query(
        'UPDATE products SET stock = stock + ? WHERE id = ?',
        [delta, productId]
      );
    }
    const [rows] = await (conn || pool).query('SELECT stock FROM products WHERE id = ?', [productId]);
    return rows[0]?.stock ?? null;
  }

  /**
   * Insert an inventory log entry.
   */
  async createLog(data, conn = null) {
    const [result] = await (conn || pool).query(
      `INSERT INTO inventory_logs
       (product_id, variant_id, type, quantity, previous_stock, new_stock, reason, batch_number, expiry_date, reference, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.productId, data.variantId || null, data.type, data.quantity,
        data.previousStock, data.newStock, data.reason || null,
        data.batchNumber || null, data.expiryDate || null,
        data.reference || null, data.createdBy || null,
      ]
    );
    return result.insertId;
  }

  /**
   * Get paginated inventory logs with optional filters.
   */
  async getLogs({ page = 1, limit = 20, type, product, from, to }, conn = null) {
    let where = '1=1';
    const params = [];

    if (product) { where += ' AND il.product_id = ?'; params.push(product); }
    if (type) { where += ' AND il.type = ?'; params.push(type); }
    if (from) { where += ' AND il.created_at >= ?'; params.push(new Date(from)); }
    if (to) { where += ' AND il.created_at <= ?'; params.push(new Date(to)); }

    const offset = (page - 1) * limit;

    const [rows] = await pool.query(
      `SELECT il.*, il.id AS _id,
              il.product_id AS productId, il.variant_id AS variantId,
              il.previous_stock AS previousStock, il.new_stock AS newStock,
              il.batch_number AS batchNumber, il.expiry_date AS expiryDate,
              il.created_at AS createdAt,
              p.name AS product_name, p.thumbnail AS product_thumbnail,
              pv.name AS variant_name,
              u.name AS created_by_name
       FROM inventory_logs il
       LEFT JOIN products p ON il.product_id = p.id
       LEFT JOIN product_variants pv ON il.variant_id = pv.id
       LEFT JOIN users u ON il.created_by = u.id
       WHERE ${where}
       ORDER BY il.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countResult] = await pool.query(
      `SELECT COUNT(*) AS total FROM inventory_logs il WHERE ${where}`,
      params
    );

    return { rows, total: countResult[0].total };
  }

  /**
   * Create a batch record.
   */
  async createBatch(data, conn = null) {
    const [result] = await (conn || pool).query(
      `INSERT INTO batches (product_id, variant_id, batch_number, received_quantity, available_quantity, expiry_date, reference, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.productId, data.variantId || null, data.batchNumber,
        data.receivedQuantity, data.availableQuantity,
        data.expiryDate || null, data.reference || null, data.createdBy || null,
      ]
    );
    return result.insertId;
  }

  /**
   * FEFO batch consumption. Deducts qty from earliest-expiring batches first.
   */
  async consumeBatches(productId, variantId, qty, conn = null) {
    const [batches] = await (conn || pool).query(
      `SELECT * FROM batches
       WHERE product_id = ? AND (variant_id = ? OR (? IS NULL AND variant_id IS NULL))
             AND available_quantity > 0
       ORDER BY expiry_date ASC, created_at ASC`,
      [productId, variantId || null, variantId || null]
    );

    let remaining = qty;
    for (const b of batches) {
      if (remaining <= 0) break;
      const take = Math.min(b.available_quantity, remaining);
      await (conn || pool).query(
        'UPDATE batches SET available_quantity = available_quantity - ? WHERE id = ?',
        [take, b.id]
      );
      remaining -= take;
    }
  }

  /**
   * Get batches expiring within N days.
   */
  async getExpiring(days = 30, limit = 100) {
    const [rows] = await pool.query(
      `SELECT b.*, b.id AS _id,
              b.batch_number AS batchNumber,
              b.available_quantity AS availableQuantity,
              b.received_quantity AS initialQuantity,
              b.expiry_date AS expiryDate,
              b.created_at AS createdAt,
              p.name AS product_name,
              pv.name AS variant_name
       FROM batches b
       LEFT JOIN products p ON b.product_id = p.id
       LEFT JOIN product_variants pv ON b.variant_id = pv.id
       WHERE b.available_quantity > 0
             AND b.expiry_date IS NOT NULL
             AND b.expiry_date <= DATE_ADD(NOW(), INTERVAL ? DAY)
       ORDER BY b.expiry_date ASC
       LIMIT ?`,
      [days, Math.min(500, limit)]
    );
    return rows;
  }

  /**
   * Get all batches (for admin batch tracking tab).
   */
  async getAllBatches() {
    const [rows] = await pool.query(
      `SELECT b.*, b.id AS _id,
              b.batch_number AS batchNumber,
              b.available_quantity AS availableQuantity,
              b.received_quantity AS initialQuantity,
              b.expiry_date AS expiryDate,
              b.created_at AS createdAt,
              p.name AS product_name,
              pv.name AS variant_name
       FROM batches b
       LEFT JOIN products p ON b.product_id = p.id
       LEFT JOIN product_variants pv ON b.variant_id = pv.id
       ORDER BY b.created_at DESC
       LIMIT 500`
    );
    return rows;
  }
}

module.exports = new InventoryRepository();
