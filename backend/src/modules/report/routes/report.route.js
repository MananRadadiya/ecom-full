const express = require('express');
const router = express.Router();
const c = require('../controllers/report.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const validate = require('../../../common/middleware/validate');
const { ROLES } = require('../../../common/constants');
const {
  salesQuerySchema,
  productQuerySchema,
  categoryQuerySchema,
  rangeQuerySchema,
  inventoryQuerySchema,
  couponQuerySchema,
  taxQuerySchema,
} = require('../validators/report.validator');

const admin = [authenticate, authorize(ROLES.ADMIN)];

// All report endpoints are admin-only. Query params validated against 'query'.
router.get('/sales', ...admin, validate(salesQuerySchema, 'query'), c.sales);
router.get('/sales/trend', ...admin, c.salesTrend);
router.get('/products', ...admin, validate(productQuerySchema, 'query'), c.products);
router.get('/categories', ...admin, validate(categoryQuerySchema, 'query'), c.categories);
router.get('/orders', ...admin, validate(rangeQuerySchema, 'query'), c.orders);
router.get('/customers', ...admin, validate(rangeQuerySchema, 'query'), c.customers);
router.get('/inventory', ...admin, validate(inventoryQuerySchema, 'query'), c.inventory);
router.get('/coupons', ...admin, validate(couponQuerySchema, 'query'), c.coupons);
router.get('/tax', ...admin, validate(taxQuerySchema, 'query'), c.tax);

module.exports = router;


