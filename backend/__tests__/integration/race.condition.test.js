/**
 * Integration tests for the Concurrent Checkout Race Condition.
 *
 * These tests verify that two simultaneous checkouts competing for
 * the last unit of stock result in exactly ONE success and ONE failure
 * (stock exhaustion) — not two successes.
 *
 * Strategy:
 *  - Uses real MySQL in the CI environment (the CI workflow spins up
 *    mysql:8.0 and runs migrations before tests).
 *  - Skips automatically when NODE_ENV !== 'test' or DB is unavailable,
 *    so it never runs unintentionally in unit-test-only environments.
 *
 * Tags: @integration @concurrency
 */

const mysql = require('mysql2/promise');

// ── Skip the entire suite if env vars for a real DB are not set ──────────
const SKIP = process.env.SKIP_RACE_TESTS === '1' ||
             !process.env.DB_HOST ||
             process.env.DB_HOST === 'localhost_mock';

const describeOrSkip = SKIP ? describe.skip : describe;

// ─── Helpers ──────────────────────────────────────────────────────────────

let pool;

async function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host:     process.env.DB_HOST || 'localhost',
      user:     process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'test_db',
      port:     Number(process.env.DB_PORT) || 3306,
      connectionLimit: 10,
      waitForConnections: true,
    });
  }
  return pool;
}

/** Insert a minimal product with a given stock level and return its ID. */
async function seedProduct(stock) {
  const db = await getPool();
  const [res] = await db.query(
    `INSERT INTO products (name, slug, price, mrp, stock, track_inventory, is_active, category_id)
     VALUES ('Race Product', ?, 100, 100, ?, 1, 1, 1)`,
    [`race-product-${Date.now()}`, stock]
  );
  return res.insertId;
}

/** Return current stock for a product. */
async function getStock(productId) {
  const db = await getPool();
  const [[row]] = await db.query('SELECT stock FROM products WHERE id = ?', [productId]);
  return row ? row.stock : null;
}

/** Delete the product and its inventory logs to keep DB clean. */
async function cleanup(productId) {
  const db = await getPool();
  await db.query('DELETE FROM inventory_logs WHERE product_id = ?', [productId]);
  await db.query('DELETE FROM products WHERE id = ?', [productId]);
}

/**
 * Attempt to deduct `quantity` units from a product using a FOR UPDATE lock
 * inside a transaction — the same pattern used by inventory.service.deductForOrder.
 * Returns true if deduction succeeded, false if stock was insufficient.
 */
async function tryDeduct(productId, quantity) {
  const db = await getPool();
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [[row]] = await conn.query(
      'SELECT stock FROM products WHERE id = ? FOR UPDATE',
      [productId]
    );

    if (!row || row.stock < quantity) {
      await conn.rollback();
      return false;
    }

    await conn.query(
      'UPDATE products SET stock = stock - ? WHERE id = ?',
      [quantity, productId]
    );

    await conn.commit();
    return true;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// ───────────────────────────────────────────────────────────────────────────

describeOrSkip('Race Condition — Concurrent Checkout (Integration)', () => {
  afterAll(async () => {
    if (pool) await pool.end();
  });

  // ─── Scenario 1: exactly 1 unit, 2 concurrent buyers ──────────────────

  it('should allow exactly 1 of 2 concurrent checkouts when stock = 1', async () => {
    const productId = await seedProduct(1); // only 1 left

    try {
      // Fire both checkouts in true concurrency
      const [r1, r2] = await Promise.all([
        tryDeduct(productId, 1),
        tryDeduct(productId, 1),
      ]);

      const successes = [r1, r2].filter(Boolean).length;
      const failures  = [r1, r2].filter(r => !r).length;

      expect(successes).toBe(1); // exactly ONE buyer wins
      expect(failures).toBe(1);  // the other must fail

      const finalStock = await getStock(productId);
      expect(finalStock).toBe(0); // stock drained to zero
    } finally {
      await cleanup(productId);
    }
  });

  // ─── Scenario 2: 5 units, 10 concurrent buyers requesting 1 each ──────

  it('should allow exactly 5 of 10 concurrent checkouts when stock = 5', async () => {
    const productId = await seedProduct(5);

    try {
      const results = await Promise.all(
        Array.from({ length: 10 }, () => tryDeduct(productId, 1))
      );

      const successes = results.filter(Boolean).length;
      const failures  = results.filter(r => !r).length;

      expect(successes).toBe(5);
      expect(failures).toBe(5);

      const finalStock = await getStock(productId);
      expect(finalStock).toBe(0);
    } finally {
      await cleanup(productId);
    }
  });

  // ─── Scenario 3: stock = 0 before any request ──────────────────────────

  it('should reject all checkouts when stock is already 0', async () => {
    const productId = await seedProduct(0);

    try {
      const results = await Promise.all([
        tryDeduct(productId, 1),
        tryDeduct(productId, 1),
        tryDeduct(productId, 1),
      ]);

      const successes = results.filter(Boolean).length;
      expect(successes).toBe(0);

      const finalStock = await getStock(productId);
      expect(finalStock).toBe(0); // unchanged
    } finally {
      await cleanup(productId);
    }
  });

  // ─── Scenario 4: large quantity request vs small stock ─────────────────

  it('should not allow partial deduction — all-or-nothing', async () => {
    const productId = await seedProduct(3);

    try {
      const [r1, r2] = await Promise.all([
        tryDeduct(productId, 3), // needs exactly what's available
        tryDeduct(productId, 3), // same request concurrently
      ]);

      const successes = [r1, r2].filter(Boolean).length;
      expect(successes).toBe(1); // only one 3-unit checkout wins

      const finalStock = await getStock(productId);
      expect(finalStock).toBe(0);
    } finally {
      await cleanup(productId);
    }
  });

  // ─── Scenario 5: serial checkouts should succeed normally ──────────────

  it('should succeed for sequential checkouts when stock is sufficient', async () => {
    const productId = await seedProduct(5);

    try {
      const r1 = await tryDeduct(productId, 2);
      const r2 = await tryDeduct(productId, 2);

      expect(r1).toBe(true);
      expect(r2).toBe(true);

      const finalStock = await getStock(productId);
      expect(finalStock).toBe(1); // 5 - 2 - 2 = 1
    } finally {
      await cleanup(productId);
    }
  });
});
