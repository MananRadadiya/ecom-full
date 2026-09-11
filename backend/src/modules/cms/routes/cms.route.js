const express = require('express');
const router = express.Router();
const c = require('../controllers/cms.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const validate = require('../../../common/middleware/validate');
const { ROLES } = require('../../../common/constants');
const { createCmsPageSchema, updateCmsPageSchema } = require('../validators/cms.validator');
const audit = require('../../../common/middleware/auditLogger');

const admin = [authenticate, authorize(ROLES.ADMIN)];

// Public routes
router.get('/public', c.getPublicPages);
router.get('/public/:slug', c.getPublicBySlug);

// Admin CRUD
router.get('/', ...admin, c.getAll);
router.get('/:id', ...admin, c.getById);
router.post('/', ...admin, validate(createCmsPageSchema), audit('cms', 'create'), c.create);
router.put('/:id', ...admin, validate(updateCmsPageSchema), audit('cms', 'update'), c.update);
router.patch('/:id/toggle', ...admin, audit('cms', 'update'), c.toggleActive);
router.delete('/:id', ...admin, audit('cms', 'delete'), c.remove);

module.exports = router;