const asyncHandler = require('../../../common/middleware/asyncHandler');
const auditService = require('../services/audit.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

// Read-only. No create/update/delete endpoints exist for audit logs by design.
const getLogs = asyncHandler(async (req, res) => {
  const { logs, meta } = await auditService.getLogs(req.query);
  ApiResponse.ok(logs, 'Audit log', meta).send(res);
});

module.exports = { getLogs };


