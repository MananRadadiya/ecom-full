const mysql = require('mysql2/promise');
require('dotenv').config();

async function syncBatches() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'flow-work',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  try {
    console.log('--- Starting Stock Reconciliation ---');
    
    // 1. Sync simple products
    const [products] = await pool.query('SELECT id, name, stock FROM products WHERE has_variants = 0 AND track_inventory = 1 AND stock > 0');
    console.log(`Found ${products.length} simple products with stock.`);
    
    let synced = 0;
    for (const p of products) {
      const [batches] = await pool.query('SELECT SUM(available_quantity) as total_batch_stock FROM batches WHERE product_id = ?', [p.id]);
      const currentBatchStock = Number(batches[0].total_batch_stock || 0);
      
      const missingStock = p.stock - currentBatchStock;
      
      if (missingStock > 0) {
        console.log(`Product "${p.name}" (ID ${p.id}) has ${p.stock} stock but only ${currentBatchStock} in batches. Adding ${missingStock}...`);
        await pool.query(
          `INSERT INTO batches (product_id, batch_number, received_quantity, available_quantity, reference, created_by)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [p.id, `SYNC-${Date.now()}`, missingStock, missingStock, 'RECONCILIATION', null]
        );
        synced++;
      } else if (missingStock < 0) {
        console.warn(`Warning: Product "${p.name}" has more batch stock (${currentBatchStock}) than product stock (${p.stock}).`);
      }
    }
    
    // 2. Sync variant products
    const [variants] = await pool.query(
      `SELECT pv.id, pv.product_id, pv.name, pv.stock, p.name as product_name
       FROM product_variants pv
       JOIN products p ON pv.product_id = p.id
       WHERE p.has_variants = 1 AND p.track_inventory = 1 AND pv.stock > 0`
    );
    console.log(`Found ${variants.length} variant products with stock.`);
    
    let variantSynced = 0;
    for (const v of variants) {
      const [batches] = await pool.query('SELECT SUM(available_quantity) as total_batch_stock FROM batches WHERE variant_id = ?', [v.id]);
      const currentBatchStock = Number(batches[0].total_batch_stock || 0);
      
      const missingStock = v.stock - currentBatchStock;
      
      if (missingStock > 0) {
        console.log(`Variant "${v.product_name} - ${v.name}" has ${v.stock} stock but only ${currentBatchStock} in batches. Adding ${missingStock}...`);
        await pool.query(
          `INSERT INTO batches (product_id, variant_id, batch_number, received_quantity, available_quantity, reference, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [v.product_id, v.id, `SYNC-${Date.now()}`, missingStock, missingStock, 'RECONCILIATION', null]
        );
        variantSynced++;
      }
    }

    console.log('--- Reconciliation Complete ---');
    console.log(`Synced ${synced} simple products and ${variantSynced} variants.`);
    
  } catch (error) {
    console.error('Error during reconciliation:', error);
  } finally {
    pool.end();
  }
}

syncBatches();
