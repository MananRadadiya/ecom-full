const winston = require('winston');

// Try to use daily rotate file in production; fall back to basic file transport
let DailyRotateFile;
try { DailyRotateFile = require('winston-daily-rotate-file'); } catch { /* optional dependency */ }

const fileTransports = DailyRotateFile ? [
  new DailyRotateFile({
    filename: 'logs/error-%DATE%.log',
    level: 'error',
    datePattern: 'YYYY-MM-DD',
    maxSize: '20m',
    maxFiles: '14d',
    zippedArchive: true,
  }),
  new DailyRotateFile({
    filename: 'logs/combined-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    maxSize: '50m',
    maxFiles: '30d',
    zippedArchive: true,
  }),
] : [
  new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
  new winston.transports.File({ filename: 'logs/combined.log' }),
];

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'groceryhub-api' },
  transports: [
    new winston.transports.Console({
      format: process.env.NODE_ENV === 'production' 
        ? winston.format.json()
        : winston.format.combine(
            winston.format.colorize(),
            winston.format.printf(({ level, message, timestamp, stack }) => {
              if (stack) {
                return `${timestamp} ${level}: ${message}\n${stack}`;
              }
              return `${timestamp} ${level}: ${message}`;
            })
          ),
    }),
    ...fileTransports,
  ],
});

module.exports = logger;
