const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const validate = require('../../../common/middleware/validate');
const { updateProfileSchema, addressSchema, addSavedPaymentSchema } = require('../validators/user.validator');
const { changePasswordSchema } = require('../../auth/validators/auth.validator');
const { ROLES } = require('../../../common/constants');

// ─── Customer Profile (Protected) ─────────────────────
router.get('/profile', authenticate, userController.getProfile);
router.put('/profile', authenticate, validate(updateProfileSchema), userController.updateProfile);
router.delete('/profile', authenticate, userController.deleteAccount);
router.put('/change-password', authenticate, validate(changePasswordSchema), userController.changePassword);

// ─── Notification preferences (Protected) ─────────────
router.get('/notification-prefs', authenticate, userController.getNotificationPrefs);
router.put('/notification-prefs', authenticate, userController.updateNotificationPrefs);

// ─── Saved payment methods (Protected) ────────────────
router.get('/payments', authenticate, userController.getSavedPayments);
router.post('/payments', authenticate, validate(addSavedPaymentSchema), userController.addSavedPayment);
router.delete('/payments/:paymentId', authenticate, userController.removeSavedPayment);

// ─── Addresses (Protected) ────────────────────────────
router.get('/addresses', authenticate, userController.getAddresses);
router.post('/addresses', authenticate, validate(addressSchema), userController.addAddress);
router.put('/addresses/:addressId', authenticate, validate(addressSchema), userController.updateAddress);
router.delete('/addresses/:addressId', authenticate, userController.removeAddress);

// ─── Admin: Customer Management (Admin Only) ──────────
router.get('/customers', authenticate, authorize(ROLES.ADMIN), userController.getCustomers);
router.get('/customers/export', authenticate, authorize(ROLES.ADMIN), userController.exportCustomers);
router.get('/customers/stats', authenticate, authorize(ROLES.ADMIN), userController.getCustomerStats);
router.get('/customers/:id', authenticate, authorize(ROLES.ADMIN), userController.getCustomerById);
router.patch('/customers/:id/toggle-active', authenticate, authorize(ROLES.ADMIN), userController.toggleCustomerActive);
router.patch('/customers/:id/toggle-blocked', authenticate, authorize(ROLES.ADMIN), userController.toggleCustomerBlocked);

// ─── Admin: Delivery Partners ─────────────────────────
router.get('/delivery-partners', authenticate, authorize(ROLES.ADMIN), userController.getDeliveryPartners);
router.post('/delivery-partners', authenticate, authorize(ROLES.ADMIN), userController.addDeliveryPartner);

module.exports = router;
