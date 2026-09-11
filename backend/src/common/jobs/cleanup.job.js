const cron = require('node-cron');
const pool = require('../config/db.config');
const logger = require('../utils/logger');

let scheduledTask = null;

// ─── Pending account cleanup ──────────────────────────────────────────────
async function cleanupPendingAccounts() {
  try {
    // Exclude pending users who have active (non-cancelled) orders to prevent orphaning order data
    const [result] = await pool.query(
      `DELETE FROM users
       WHERE status = 'pending'
         AND created_at < NOW() - INTERVAL 24 HOUR
         AND id NOT IN (SELECT DISTINCT user_id FROM orders WHERE status NOT IN ('cancelled'))`
    );
    if (result.affectedRows > 0) {
      logger.info(`🧹 Cleaned up ${result.affectedRows} expired pending accounts.`);
    }
  } catch (err) {
    logger.error('Failed to cleanup pending accounts', err);
  }
}

// ─── Abandoned order expiry ───────────────────────────────────────────────
// Orders that remain `pending` with `payment_status = pending` for > 24h
// are auto-cancelled and their inventory is restocked.
// This prevents indefinite stock lock-up from abandoned checkouts.
async function expireAbandonedOrders() {
  try {
    // Find expired unpaid orders
    const [rows] = await pool.query(
      `SELECT o.id, o.order_id,
              JSON_ARRAYAGG(JSON_OBJECT('product_id', oi.product_id, 'variant_id', oi.variant_id, 'quantity', oi.quantity)) AS items
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE o.status = 'pending'
         AND o.payment_status = 'pending'
         AND o.created_at < NOW() - INTERVAL 24 HOUR
       GROUP BY o.id`
    );

    if (!rows.length) return;

    
    for (const row of rows) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();

        // Restock each item
        const items = typeof row.items === 'string' ? JSON.parse(row.items) : row.items;
        for (const item of items) {
          if (item.variant_id) {
            await conn.query(
              'UPDATE product_variants SET stock = stock + ? WHERE id = ? AND product_id = ?',
              [item.quantity, item.variant_id, item.product_id]
            );
            await conn.query(
              'UPDATE products SET stock = (SELECT COALESCE(SUM(stock), 0) FROM product_variants WHERE product_id = ?) WHERE id = ?',
              [item.product_id, item.product_id]
            );
          } else {
            await conn.query(
              'UPDATE products SET stock = stock + ? WHERE id = ?',
              [item.quantity, item.product_id]
            );
          }
        }

        // Cancel the order
        await conn.query(
          `UPDATE orders SET
             status = 'cancelled',
             cancellation_reason = 'Automatically cancelled — payment not received within 24 hours',
             cancelled_by = 'system',
             cancelled_at = NOW()
           WHERE id = ?`,
          [row.id]
        );

        // Add timeline entry
        await conn.query(
          `INSERT INTO order_timeline (order_id, status, message, created_at)
           VALUES (?, 'cancelled', 'Order expired — payment not received within 24 hours', NOW())`,
          [row.id]
        );

        await conn.commit();
        logger.info(`⏰ Expired abandoned order ${row.order_id} and restocked ${items.length} items.`);
      } catch (err) {
        await conn.rollback();
        logger.error(`Failed to expire abandoned order ${row.order_id}`, err);
      } finally {
        conn.release();
      }
    }
  } catch (err) {
    logger.error('Failed to run abandoned order expiry job', err);
  }
}

function initCleanupJobs() {
  // Run every hour at minute 0
  scheduledTask = cron.schedule('0 * * * *', async () => {
    await cleanupPendingAccounts();
    await expireAbandonedOrders();
  });

  logger.info('🕰️  Cleanup jobs initialized (pending accounts + abandoned orders)');
}

function stopCleanupJobs() {
  if (scheduledTask) {
    scheduledTask.stop();
    logger.info('🕰️  Cleanup jobs stopped');
  }
}

module.exports = { initCleanupJobs, stopCleanupJobs };
