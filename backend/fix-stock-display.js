const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixProductStock() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'flow-work',
  });

  try {
    console.log('--- Fixing Variant Products Stock ---');
    // Get all products that have variants
    const [products] = await pool.query('SELECT id, name, stock FROM products WHERE has_variants = 1');
    
    for (const p of products) {
      const [variants] = await pool.query('SELECT SUM(stock) as total_stock FROM product_variants WHERE product_id = ?', [p.id]);
      const trueTotal = Number(variants[0].total_stock || 0);
      
      if (p.stock !== trueTotal) {
        console.log(`Updating "${p.name}": changing overall stock from ${p.stock} to ${trueTotal}`);
        await pool.query('UPDATE products SET stock = ? WHERE id = ?', [trueTotal, p.id]);
      }
    }
    console.log('--- Done ---');
  } finally {
    pool.end();
  }
}

fixProductStock();
