const express = require('express');
const router = express.Router();
const c = require('../controllers/cms.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const validate = require('../../../common/middleware/validate');
const { ROLES } = require('../../../common/constants');
const { createCmsPageSchema, updateCmsPageSchema } = require('../validators/cms.validator');

const admin = [authenticate, authorize(ROLES.ADMIN)];

// â”€â”€â”€ Public routes â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.get('/public', c.getPublicPages);
router.get('/public/:slug', c.getPublicBySlug);

// â”€â”€â”€ Admin CRUD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.get('/', ...admin, c.getAll);
router.get('/:id', ...admin, c.getById);
router.post('/', ...admin, validate(createCmsPageSchema), c.create);
router.put('/:id', ...admin, validate(updateCmsPageSchema), c.update);
router.patch('/:id/toggle', ...admin, c.toggleActive);
router.delete('/:id', ...admin, c.remove);

module.exports = router;