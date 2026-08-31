const ApiError = require('../utils/ApiError');
const env = require('../config/env.config');

/*
 * Global error handler middleware
*/
const errorHandler = (err, req, res, next) => {
  let error = err;

  // If not already an ApiError, wrap it
  if (!(error instanceof ApiError)) {
    // ─── MySQL: Duplicate entry ───
    if (error.code === 'ER_DUP_ENTRY') {
      // Extract field name from MySQL error message
      // Example: "Duplicate entry 'test@email.com' for key 'users.email'"
      const match = error.message.match(/for key '(?:.*\.)?(.+?)'/);
      const field = match ? match[1] : 'field';
      error = ApiError.conflict(`${field} already exists`);
    }
    // ─── MySQL: Foreign key constraint fails ─────────────────────
    else if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_NO_REFERENCED_ROW') {
      error = ApiError.badRequest('Referenced record does not exist');
    }
    // ─── MySQL: Cannot delete parent row (FK in use) ─────────────
    else if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      error = ApiError.conflict('Cannot delete this record because it is referenced by other records');
    }
    // ─── MySQL: Unknown column / bad field ───────────────────────
    else if (error.code === 'ER_BAD_FIELD_ERROR') {
      error = ApiError.badRequest('Invalid field in request');
    }
    // ─── MySQL: Data too long for column ─────────────────────────
    else if (error.code === 'ER_DATA_TOO_LONG') {
      const match = error.message.match(/column '(.+?)'/);
      const field = match ? match[1] : 'field';
      error = ApiError.badRequest(`Value too long for ${field}`);
    }
    // ─── MySQL: Incorrect value type ─────────────────────────────
    else if (error.code === 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD') {
      error = ApiError.badRequest('Invalid value type in request');
    }
    // ─── MySQL: Connection errors ────────────────────────────────
    else if (error.code === 'ECONNREFUSED' || error.code === 'PROTOCOL_CONNECTION_LOST') {
      error = ApiError.internal('Database connection error');
    }
    // ─── JWT errors ─────────────
    else if (error.name === 'JsonWebTokenError') {
      error = ApiError.unauthorized('Invalid token');
    } else if (error.name === 'TokenExpiredError') {
      error = ApiError.unauthorized('Token expired');
    }
    // ─── Multer errors ───────────────────────────────
    else if (error.code === 'LIMIT_FILE_SIZE') {
      error = ApiError.badRequest('File too large');
    } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      error = ApiError.badRequest('Unexpected file field');
    }
    // ─── Generic errors ──────────────────────────────────────────
    else {
      const statusCode = error.statusCode || 500;
      const message = error.message || 'Internal Server Error';
      error = new ApiError(statusCode, message);
    }
  }

  const response = {
    success: false,
    message: error.message,
    ...(error.errors.length > 0 && { errors: error.errors }),
    ...(env.NODE_ENV === 'development' && { stack: err.stack }),
  };

  // Log error in development
  const logger = require('../utils/logger');
  if (env.NODE_ENV === 'development') {
    logger.error('❌ Error:', {
      message: err.message,
      statusCode: error.statusCode,
      url: req.originalUrl,
      method: req.method,
      ...(err.code && { mysqlCode: err.code }),
      stack: err.stack,
    });
  } else {
    // In production, log only server errors
    if (error.statusCode >= 500) {
      logger.error(`❌ Server Error: ${err.message} at ${req.originalUrl}`, err);
    }
  }

  res.status(error.statusCode).json(response);
};

module.exports = errorHandler;
