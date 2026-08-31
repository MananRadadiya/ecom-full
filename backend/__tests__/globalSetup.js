const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

module.exports = async () => {
  if (process.env.USE_REAL_DB !== 'true') return;

  console.log('\n[Jest Global Setup] Creating test database...');
  
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  const testDbName = `${process.env.DB_NAME || 'grocery_ecommerce'}_test`;
  process.env.DB_NAME = testDbName;

  await conn.query(`DROP DATABASE IF EXISTS \`${testDbName}\``);
  await conn.query(`CREATE DATABASE \`${testDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${testDbName}\``);

  console.log(`[Jest Global Setup] Running migrations on ${testDbName}...`);
  const migration = require('../src/migrations/001_initial_schema.js');
  await migration.up(conn);

  console.log('[Jest Global Setup] Database ready.');
  await conn.end();
};
