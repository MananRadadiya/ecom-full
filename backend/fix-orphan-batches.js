const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixOrphans() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'flow-work',
  });

  try {
    const [orphanBatches] = await pool.query(`
      SELECT b.id, b.product_id, p.name as product_name
      FROM batches b
      JOIN products p ON b.product_id = p.id
      WHERE p.has_variants = 1 AND b.variant_id IS NULL
    `);

    console.log(`Found ${orphanBatches.length} orphan batches for variant products.`);

    let fixedCount = 0;
    for (const batch of orphanBatches) {
      const [variants] = await pool.query('SELECT id, name FROM product_variants WHERE product_id = ? LIMIT 1', [batch.product_id]);
      if (variants.length > 0) {
        const firstVariantId = variants[0].id;
        await pool.query('UPDATE batches SET variant_id = ? WHERE id = ?', [firstVariantId, batch.id]);
        console.log(`Fixed batch ID ${batch.id} (${batch.product_name}): assigned to variant ${variants[0].name} (ID: ${firstVariantId})`);
        fixedCount++;
      }
    }
    
    console.log(`Fixed ${fixedCount} batches successfully.`);
  } finally {
    pool.end();
  }
}

fixOrphans();
