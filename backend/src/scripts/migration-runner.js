const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const run = async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  const DB = process.env.DB_NAME || 'grocery_ecommerce';
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${DB}\``);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      migration_name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const action = process.argv[2] || 'up'; // 'up' or 'down'
  const migrationsDir = path.resolve(__dirname, '../migrations');
  
  if (!fs.existsSync(migrationsDir)) {
    console.log('No migrations directory found.');
    process.exit(0);
  }

  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.js')).sort();

  if (action === 'up') {
    const [applied] = await conn.query('SELECT migration_name FROM schema_migrations');
    const appliedNames = applied.map(r => r.migration_name);

    for (const file of files) {
      if (!appliedNames.includes(file)) {
        console.log(`Running migration (up): ${file}`);
        const migration = require(path.join(migrationsDir, file));
        try {
          await migration.up(conn);
          await conn.query('INSERT INTO schema_migrations (migration_name) VALUES (?)', [file]);
          console.log(`✅ ${file} applied successfully.`);
        } catch (err) {
          console.error(`❌ Error in ${file}:`, err);
          process.exit(1);
        }
      }
    }
    console.log('All migrations applied.');
  } else if (action === 'down') {
    const [applied] = await conn.query('SELECT migration_name FROM schema_migrations ORDER BY id DESC LIMIT 1');
    if (applied.length === 0) {
      console.log('No migrations to rollback.');
    } else {
      const file = applied[0].migration_name;
      console.log(`Rolling back migration: ${file}`);
      const migration = require(path.join(migrationsDir, file));
      try {
        if (migration.down) {
          await migration.down(conn);
        }
        await conn.query('DELETE FROM schema_migrations WHERE migration_name = ?', [file]);
        console.log(`⏪ ${file} rolled back successfully.`);
      } catch (err) {
        console.error(`❌ Error rolling back ${file}:`, err);
        process.exit(1);
      }
    }
  }

  await conn.end();
};

run().catch((err) => {
  console.error('❌ Migration runner failed:', err);
  process.exit(1);
});
