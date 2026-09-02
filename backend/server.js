const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const path = require('path');

const env = require('./src/common/config/env.config');
const { testConnection } = require('./src/common/config/db.config');
const corsOptions = require('./src/common/config/cors.config');
const errorHandler = require('./src/common/middleware/errorHandler');
const ApiError = require('./src/common/utils/ApiError');
const { globalLimiter } = require('./src/common/middleware/rateLimiter');
const csrfProtection = require('./src/common/middleware/csrf');

const app = express();

// ─── Security Middleware ──────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
      connectSrc: ["'self'", "https://api.razorpay.com"],
    },
  },
}));
app.use(cors(corsOptions));
app.use(globalLimiter);

// ─── Body Parsers ─────────────────────────────────────
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf.toString();
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ─── Compression ──────────────────────────────────────
app.use(compression());

const logger = require('./src/common/utils/logger');

// ─── Logging ──────────────────────────────────────────
const morganStream = {
  write: (message) => logger.info(message.trim())
};

if (env.NODE_ENV === 'development') {
  app.use(morgan('dev', { stream: morganStream }));
} else {
  app.use(morgan('combined', { stream: morganStream }));
}

// ─── Static Files (uploads & email previews) ──────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
if (env.NODE_ENV === 'development') {
  app.use('/email-previews', express.static(path.join(__dirname, 'email_previews')));
}

// ─── Health Check ─────────────────────────────────────
app.get('/api/health', async (req, res) => {
  let dbStatus = 'unknown';
  try {
    const pool = require('./src/common/config/db.config');
    await pool.query('SELECT 1');
    dbStatus = 'connected';
  } catch {
    dbStatus = 'disconnected';
  }

  const memUsage = process.memoryUsage();
  res.status(dbStatus === 'connected' ? 200 : 503).json({
    success: dbStatus === 'connected',
    message: 'Grocery E-Commerce API is running',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    database: dbStatus,
    memory: {
      rss: Math.round(memUsage.rss / 1024 / 1024) + 'MB',
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + 'MB',
    },
  });
});

// ─── CSRF Protection ────────────────────────────────────
app.use(csrfProtection);

// ─── API Routes ───────────────────────────────────────
app.use('/api/v1', require('./src/common/routes/index'));

// ─── 404 Handler ──────────────────────────────────────
app.use((req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
});

// ─── Global Error Handler ─────────────────────────────
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────
const startServer = async () => {
  try {
    // Test MySQL connection (replaces old MongoDB connectDB)
    await testConnection();

    app.listen(env.PORT, () => {
      console.log(`
╔══════════════════════════════════════════════════╗
║   🛒 Grocery E-Commerce API Server               ║
║   Environment: ${env.NODE_ENV.padEnd(33)} ║
║   Port: ${String(env.PORT).padEnd(40)} ║
║   Database: ${env.DB_NAME.padEnd(36)} ║
║   API: http://localhost:${env.PORT}/api/v1${' '.repeat(14)}║
╚══════════════════════════════════════════════════╝
      `);
      
      // Start background job for cleanup
      setInterval(async () => {
        try {
          const pool = require('./src/common/config/db.config');
          const [result] = await pool.query(
            "DELETE FROM users WHERE status = 'pending' AND created_at < NOW() - INTERVAL 24 HOUR"
          );
          if (result.affectedRows > 0) {
            console.log(`🧹 Cleaned up ${result.affectedRows} expired pending accounts.`);
          }
        } catch (err) {
          console.error('Failed to cleanup pending accounts', err);
        }
      }, 60 * 60 * 1000); // Run every hour
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;
