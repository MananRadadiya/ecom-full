const express = require('express');
const router = express.Router();
const c = require('../controllers/banner.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const { cloudinarySingle } = require('../../../common/middleware/upload');
const { ROLES } = require('../../../common/constants');
const admin = [authenticate, authorize(ROLES.ADMIN)];

// Public: get active banners
router.get('/', c.getAll);
router.get('/:id', c.getById);

// Admin CRUD
router.post('/', ...admin, ...cloudinarySingle('banners'), c.create);
router.put('/:id', ...admin, ...cloudinarySingle('banners'), c.update);
router.patch('/:id/toggle', ...admin, c.toggleActive);
router.patch('/reorder', ...admin, c.reorder);
router.delete('/:id', ...admin, c.remove);

module.exports = router;
