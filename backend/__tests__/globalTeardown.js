const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

module.exports = async () => {
  if (process.env.USE_REAL_DB !== 'true') return;

  console.log('\n[Jest Global Teardown] Dropping test database...');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  });

  const testDbName = `${process.env.DB_NAME || 'grocery_ecommerce'}_test`;
  await conn.query(`DROP DATABASE IF EXISTS \`${testDbName}\``);
  await conn.end();
  console.log('[Jest Global Teardown] Done.');
};
