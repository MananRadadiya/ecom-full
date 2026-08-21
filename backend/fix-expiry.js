const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixExpiryDates() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'flow-work',
  });

  try {
    const [result] = await pool.query(`
      UPDATE batches 
      SET expiry_date = DATE_ADD(NOW(), INTERVAL 6 MONTH)
      WHERE expiry_date IS NULL 
         OR expiry_date < '2020-01-01'
    `);

    console.log(`Updated expiry date for ${result.affectedRows} batches.`);
  } finally {
    pool.end();
  }
}

fixExpiryDates();
