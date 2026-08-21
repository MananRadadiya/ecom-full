/**
 * Audit Log Model — MySQL
 */
const pool = require('../../../common/config/db.config');
const { resolvePagination, buildPaginationMeta } = require('../../../common/utils/pagination');

const REDACT_KEYS = [
  'password', 'newPassword', 'currentPassword', 'confirmPassword',
  'otp', 'token', 'accessToken', 'refreshToken',
  'razorpaySignature', 'razorpayPaymentId', 'cvv', 'cardNumber',
];

const redact = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  const out = Array.isArray(obj) ? [] : {};
  for (const [k, v] of Object.entries(obj)) {
    if (REDACT_KEYS.includes(k)) out[k] = '[redacted]';
    else if (v && typeof v === 'object') out[k] = redact(v);
    else out[k] = v;
  }
  return out;
};

class AuditModel {
  _shape(row) {
    if (!row) return null;
    return {
      _id: row.id,
      id: row.id,
      actor: row.actor_id ? { _id: row.actor_id, name: row.actor_name, email: row.actor_email || null } : null,
      actorName: row.actor_name,
      action: row.action,
      module: row.module,
      targetId: row.target_id,
      details: typeof row.details === 'string' ? JSON.parse(row.details) : row.details,
      ip: row.ip,
      method: row.method,
      path: row.path,
      statusCode: row.status_code,
      createdAt: row.created_at,
    };
  }

  async record({ actor, actorName, action, module, targetId, details, ip, method, path, statusCode }) {
    try {
      const redacted = details ? redact(details) : null;
      await pool.query(
        `INSERT INTO audit_logs (actor_id, actor_name, action, module, target_id, details, ip, method, path, status_code)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          actor || null, actorName || null, action, module,
          targetId ? String(targetId) : null,
          redacted ? JSON.stringify(redacted) : null,
          ip || null, method || null, path || null, statusCode || null,
        ]
      );
    } catch (err) {
      console.warn('⚠️ Audit log write failed (non-blocking):', err.message);
    }
  }

  async getLogs(query = {}) {
    const { page, limit, offset } = resolvePagination(query);
    const conditions = [];
    const values = [];

    if (query.actor) { conditions.push('actor_id = ?'); values.push(query.actor); }
    if (query.module) { conditions.push('module = ?'); values.push(query.module); }
    if (query.action) { conditions.push('action = ?'); values.push(query.action); }
    if (query.from) { conditions.push('created_at >= ?'); values.push(query.from); }
    if (query.to) { conditions.push('created_at <= ?'); values.push(query.to); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT al.*, u.email AS actor_email FROM audit_logs al
       LEFT JOIN users u ON al.actor_id = u.id
       ${where} ORDER BY al.created_at DESC LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM audit_logs ${where}`, values
    );

    return {
      logs: rows.map(r => this._shape(r)),
      meta: buildPaginationMeta(total, page, limit),
    };
  }
}

module.exports = new AuditModel();
