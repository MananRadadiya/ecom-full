const crypto = require('crypto');

/**
 * Request ID middleware.
 * Assigns a unique X-Request-Id to every request for end-to-end tracing.
 * If the client (or a reverse proxy like Caddy) already sends one, it's reused.
 */
module.exports = (req, res, next) => {
  const id = req.headers['x-request-id'] || crypto.randomUUID();
  req.id = id;
  res.setHeader('X-Request-Id', id);
  next();
};
