const express = require('express');
const router = express.Router();
const c = require('../controllers/role.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorizePermission = require('../../../common/middleware/authorizePermission');
const validate = require('../../../common/middleware/validate');
const { PERMISSION_MODULES, PERMISSION_ACTIONS } = require('../../../common/constants/permissions');
const { createRoleSchema, updateRoleSchema, assignRoleSchema } = require('../validators/role.validator');

const M = PERMISSION_MODULES.ROLES;
const A = PERMISSION_ACTIONS;

// Staff management routes (before /:id to avoid param conflict)
router.get('/staff', authenticate, authorizePermission(M, A.READ), c.getStaffUsers);
router.post('/staff', authenticate, authorizePermission(M, A.CREATE), c.createStaffUser);

// Matrix & Roles routes
router.get('/', authenticate, authorizePermission(M, A.READ), c.getAll);
router.get('/matrix', authenticate, authorizePermission(M, A.READ), c.getMatrix);
router.get('/:id', authenticate, authorizePermission(M, A.READ), c.getById);
router.post('/', authenticate, authorizePermission(M, A.CREATE), validate(createRoleSchema), c.create);
router.put('/:id', authenticate, authorizePermission(M, A.UPDATE), validate(updateRoleSchema), c.update);
router.post('/assign', authenticate, authorizePermission(M, A.UPDATE), validate(assignRoleSchema), c.assign);
router.delete('/:id', authenticate, authorizePermission(M, A.DELETE), c.remove);

module.exports = router;
