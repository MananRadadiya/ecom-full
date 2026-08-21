const express = require('express');
const router = express.Router();
const c = require('../controllers/offer.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const validate = require('../../../common/middleware/validate');
const { ROLES } = require('../../../common/constants');
const { createOfferSchema, updateOfferSchema } = require('../validators/offer.validator');

const admin = [authenticate, authorize(ROLES.ADMIN)];

// ─── Public ──────────────────────────────────────
router.get('/active', c.getActiveOffers);
router.get('/:id/products', c.getFlashSaleProducts);
router.get('/:id', c.getOfferDetails);

// ─── Admin ───────────────────────────────────────
router.get('/', ...admin, c.getAll);
router.post('/', ...admin, validate(createOfferSchema), c.create);
router.put('/:id', ...admin, validate(updateOfferSchema), c.update);
router.patch('/:id/toggle', ...admin, c.toggleActive);
router.delete('/:id', ...admin, c.remove);

module.exports = router;


