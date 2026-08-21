const env = require('./env.config');

const allowedOrigins = env.CORS_ORIGINS.split(',').map((origin) => origin.trim());

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-app-source'],
  exposedHeaders: ['Content-Disposition'],
  maxAge: 86400, // 24 hours
};

module.exports = corsOptions;
// Triggering nodemon restart for .env changes
