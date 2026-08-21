const mysql = require('mysql2/promise');
const env = require('./env.config');

/**
 * MySQL connection pool (singleton).
 *
 * Uses mysql2/promise so every query returns a Promise.
 * The pool automatically manages connections — you never need to
 * manually open or close them for normal queries.
 *
 * Usage in any service / middleware:
 *   const pool = require('../../common/config/db.config');
 *   const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
 */
const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,

  // ─── Pool settings ─────────────────────────────────
  waitForConnections: true,   // queue requests when all connections are busy
  connectionLimit: 100,       // max simultaneous connections (like MongoDB's maxPoolSize)
  queueLimit: 0,              // unlimited queue (0 = no limit)

  // ─── Timezone & encoding ───────────────────────────
  timezone: '+05:30',         // IST — matches your store locale
  charset: 'utf8mb4',         // supports emojis and all Unicode

  // ─── Dates as JS Date objects, not strings ─────────
  dateStrings: false,

  // ─── Debugging (development only) ──────────────────
  // debug: env.NODE_ENV === 'development',
});

/**
 * Test the database connection.
 * Call this once at server startup. If it fails, the server should not start.
 */
const testConnection = async () => {
  let retries = 3;

  while (retries > 0) {
    try {
      const connection = await pool.getConnection();
      console.log(`✅ MySQL connected: ${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME}`);
      connection.release();
      return;
    } catch (error) {
      retries -= 1;
      console.error(`❌ MySQL connection failed (${3 - retries}/3):`, error.message);

      if (retries === 0) {
        throw new Error('Could not connect to MySQL after 3 attempts');
      }

      console.log('🔄 Retrying in 3 seconds...');
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
};

// Export both the pool (for queries) and testConnection (for startup)
module.exports = pool;
module.exports.testConnection = testConnection;
