const auditService = require('../../modules/audit/services/audit.service');

/**
 * Audit middleware factory for admin WRITE actions.
 * PLACE AT: backend/src/common/middleware/auditLogger.js
 *
 *   router.post('/', authenticate, authorizePermission('products','create'),
 *                    audit('products','create'), handler)
 *
 * It hooks res 'finish' and records the entry ONLY on a successful (2xx) response,
 * so failed/validation-rejected requests aren't logged as changes. The request body
 * is redacted (passwords/tokens/OTP/payment) before storage. Best-effort: never blocks
 * the response (see audit.service policy).
 */
const audit = (module, action) => {
  return (req, res, next) => {
    res.on('finish', () => {
      if (res.statusCode < 200 || res.statusCode >= 300) return; // only successful writes
      auditService.record({
        actor: req.user?.id || req.user?._id || null,
        actorName: req.user?.name || req.user?.email || 'Admin',
        action,
        module,
        targetId: req.params?.id || req.body?.id || null,
        details: req.body,        // redacted inside the service
        ip: req.headers['x-forwarded-for'] || req.socket?.remoteAddress || null,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
      });
    });
    next();
  };
};

module.exports = audit;


