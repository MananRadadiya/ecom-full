const express = require('express');
const router = express.Router();
const c = require('../controllers/coupon.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorizePermission = require('../../../common/middleware/authorizePermission');

// Customer: validate coupon
router.post('/validate', authenticate, c.validateCoupon);

// Admin CRUD with granular RBAC
router.get('/', authenticate, authorizePermission('coupons', 'read'), c.getAll);
router.get('/:id', authenticate, authorizePermission('coupons', 'read'), c.getById);
router.post('/', authenticate, authorizePermission('coupons', 'create'), c.create);
router.put('/:id', authenticate, authorizePermission('coupons', 'update'), c.update);
router.patch('/:id/toggle', authenticate, authorizePermission('coupons', 'update'), c.toggleActive);
router.delete('/:id', authenticate, authorizePermission('coupons', 'delete'), c.remove);

module.exports = router;
