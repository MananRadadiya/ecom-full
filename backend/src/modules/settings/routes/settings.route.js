const express = require('express');
const router = express.Router();
const c = require('../controllers/settings.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const validate = require('../../../common/middleware/validate');
const { ROLES } = require('../../../common/constants');
const { updateSettingsSchema, slotSchema, updateSlotSchema } = require('../validators/settings.validator');

const admin = [authenticate, authorize(ROLES.ADMIN)];

// â”€â”€â”€ Public: storefront settings (delivery config + active slots) â”€â”€
router.get('/public', c.getPublicSettings);

// â”€â”€â”€ Admin: settings â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.get('/', ...admin, c.getSettings);
router.put('/', ...admin, validate(updateSettingsSchema), c.updateSettings);

// â”€â”€â”€ Admin: delivery slot management â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.post('/slots', ...admin, validate(slotSchema), c.addSlot);
router.put('/slots/:slotId', ...admin, validate(updateSlotSchema), c.updateSlot);
router.delete('/slots/:slotId', ...admin, c.deleteSlot);

module.exports = router;