const express = require('express');
const router = express.Router();
const c = require('../controllers/banner.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const { cloudinarySingle } = require('../../../common/middleware/upload');
const { ROLES } = require('../../../common/constants');
const audit = require('../../../common/middleware/auditLogger');
const admin = [authenticate, authorize(ROLES.ADMIN)];

// Public: get active banners
router.get('/', c.getAll);
router.get('/:id', c.getById);

// Admin CRUD
router.post('/', ...admin, ...cloudinarySingle('banners'), audit('banners', 'create'), c.create);
router.put('/:id', ...admin, ...cloudinarySingle('banners'), audit('banners', 'update'), c.update);
router.patch('/:id/toggle', ...admin, audit('banners', 'update'), c.toggleActive);
router.patch('/reorder', ...admin, audit('banners', 'update'), c.reorder);
router.delete('/:id', ...admin, audit('banners', 'delete'), c.remove);

module.exports = router;
