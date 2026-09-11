const express = require('express');
const router = express.Router();
const c = require('../controllers/category.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const validate = require('../../../common/middleware/validate');
const { createCategorySchema, updateCategorySchema } = require('../validators/category.validator');
const { ROLES } = require('../../../common/constants');
const audit = require('../../../common/middleware/auditLogger');
const admin = [authenticate, authorize(ROLES.ADMIN)];

// Public
router.get('/', c.getCategories);
router.get('/tree', c.getCategoryTree);
router.get('/featured', c.getFeaturedCategories);
router.get('/with-count', c.getCategoriesWithCount);
router.get('/slug/:slug', c.getCategoryBySlug);
router.get('/:id', c.getCategoryById);

// Admin only
router.post('/', ...admin, validate(createCategorySchema), audit('categories', 'create'), c.createCategory);
router.put('/:id', ...admin, validate(updateCategorySchema), audit('categories', 'update'), c.updateCategory);
router.delete('/:id', ...admin, audit('categories', 'delete'), c.deleteCategory);

module.exports = router;
