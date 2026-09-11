const express = require('express');
const router = express.Router();
const c = require('../controllers/brand.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const validate = require('../../../common/middleware/validate');
const { createBrandSchema, updateBrandSchema } = require('../validators/brand.validator');
const { ROLES } = require('../../../common/constants');
const audit = require('../../../common/middleware/auditLogger');
const admin = [authenticate, authorize(ROLES.ADMIN)];

// Public
router.get('/', c.getBrands);
router.get('/active', c.getActiveBrands);
router.get('/featured', c.getFeaturedBrands);
router.get('/slug/:slug', c.getBrandBySlug);
router.get('/:id', c.getBrandById);

// Admin only
router.post('/', ...admin, validate(createBrandSchema), audit('brands', 'create'), c.createBrand);
router.put('/:id', ...admin, validate(updateBrandSchema), audit('brands', 'update'), c.updateBrand);
router.delete('/:id', ...admin, audit('brands', 'delete'), c.deleteBrand);

module.exports = router;
