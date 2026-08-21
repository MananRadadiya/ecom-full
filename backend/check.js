const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'flow-work',
  });
  
  const [rows] = await pool.query('SELECT p.name, p.has_variants, pv.name as variant_name FROM products p LEFT JOIN product_variants pv ON p.id = pv.product_id WHERE p.id IN (1, 9, 4, 10, 32)');
  console.log(rows);
  process.exit(0);
}
run();
