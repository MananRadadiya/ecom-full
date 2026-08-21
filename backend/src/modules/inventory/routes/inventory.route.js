const express = require('express');
const router = express.Router();
const c = require('../controllers/inventory.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const validate = require('../../../common/middleware/validate');
const { ROLES } = require('../../../common/constants');
const {
  inSchema, outSchema, adjustmentSchema, logsQuerySchema, expiringQuerySchema,
} = require('../validators/inventory.validator');

const admin = [authenticate, authorize(ROLES.ADMIN)];

// ─── Stock movements (all admin, all audit-logged) ──
router.post('/stock-in', ...admin, validate(inSchema), c.stockIn);
router.post('/purchase', ...admin, validate(inSchema), c.purchase);
router.post('/stock-out', ...admin, validate(outSchema), c.stockOut);
router.post('/damage', ...admin, validate(outSchema), c.damage);
router.post('/adjustment', ...admin, validate(adjustmentSchema), c.adjustment);

// ─── Read ────────────────────────────────────────
router.get('/logs', ...admin, validate(logsQuerySchema, 'query'), c.logs);
router.get('/batches', ...admin, c.batches);
router.get('/expiring', ...admin, validate(expiringQuerySchema, 'query'), c.expiring);

// NOTE: Stock Transfer is intentionally NOT implemented. This project has no
// warehouse / location model, so a source→destination transfer would be fake.
// Add a Warehouse model first, then a /transfer route, if multi-location is needed.

module.exports = router;


