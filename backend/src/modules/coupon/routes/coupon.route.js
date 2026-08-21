const express = require('express');
const router = express.Router();
const c = require('../controllers/coupon.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const { ROLES } = require('../../../common/constants');
const admin = [authenticate, authorize(ROLES.ADMIN)];

// Customer: validate coupon
router.post('/validate', authenticate, c.validateCoupon);

// Admin CRUD
router.get('/', ...admin, c.getAll);
router.get('/:id', ...admin, c.getById);
router.post('/', ...admin, c.create);
router.put('/:id', ...admin, c.update);
router.patch('/:id/toggle', ...admin, c.toggleActive);
router.delete('/:id', ...admin, c.remove);

module.exports = router;
