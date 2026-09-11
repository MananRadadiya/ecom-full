const express = require('express');
const router = express.Router();
const c = require('../controllers/settings.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const validate = require('../../../common/middleware/validate');
const { ROLES } = require('../../../common/constants');
const { updateSettingsSchema, slotSchema, updateSlotSchema } = require('../validators/settings.validator');
const audit = require('../../../common/middleware/auditLogger');

const admin = [authenticate, authorize(ROLES.ADMIN)];

// Public: storefront settings (delivery config + active slots)
router.get('/public', c.getPublicSettings);

// Admin: settings
router.get('/', ...admin, c.getSettings);
router.put('/', ...admin, validate(updateSettingsSchema), audit('settings', 'update'), c.updateSettings);

// Admin: delivery slot management
router.post('/slots', ...admin, validate(slotSchema), audit('settings', 'create'), c.addSlot);
router.put('/slots/:slotId', ...admin, validate(updateSlotSchema), audit('settings', 'update'), c.updateSlot);
router.delete('/slots/:slotId', ...admin, audit('settings', 'delete'), c.deleteSlot);

module.exports = router;