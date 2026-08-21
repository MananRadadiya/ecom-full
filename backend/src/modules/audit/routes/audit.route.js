const express = require('express');
const router = express.Router();
const c = require('../controllers/audit.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorizePermission = require('../../../common/middleware/authorizePermission');
const { PERMISSION_MODULES, PERMISSION_ACTIONS } = require('../../../common/constants/permissions');

// Viewing the audit trail is gated behind the 'roles' module read permission
// (audit/roles are the security-admin surface). Read-only: no write routes.
router.get(
  '/',
  authenticate,
  authorizePermission(PERMISSION_MODULES.ROLES, PERMISSION_ACTIONS.READ),
  c.getLogs
);

module.exports = router;


