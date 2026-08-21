/**
 * Audit Service — MySQL (delegates to model; non-blocking by design)
 */
const auditModel = require('../models/auditLog.model');

class AuditService {
  /**
   * Best-effort record. MUST NOT throw or block any admin action.
   */
  async record(params) {
    // Fire-and-forget: errors are swallowed in the model
    auditModel.record(params);
  }

  async getLogs(query = {}) {
    return auditModel.getLogs(query);
  }
}

module.exports = new AuditService();
