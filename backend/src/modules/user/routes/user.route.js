const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorizePermission = require('../../../common/middleware/authorizePermission');
const validate = require('../../../common/middleware/validate');
const audit = require('../../../common/middleware/auditLogger');
const { updateProfileSchema, addressSchema, addSavedPaymentSchema } = require('../validators/user.validator');
const { changePasswordSchema } = require('../../auth/validators/auth.validator');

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

// ─── Admin: Customer Management (Granular RBAC) ──────────
router.get('/customers', authenticate, authorizePermission('customers', 'read'), userController.getCustomers);
router.get('/customers/export', authenticate, authorizePermission('customers', 'read'), userController.exportCustomers);
router.get('/customers/stats', authenticate, authorizePermission('customers', 'read'), userController.getCustomerStats);
router.get('/customers/:id', authenticate, authorizePermission('customers', 'read'), userController.getCustomerById);
router.patch('/customers/:id/toggle-active', authenticate, authorizePermission('customers', 'update'), audit('customers', 'update'), userController.toggleCustomerActive);
router.patch('/customers/:id/toggle-blocked', authenticate, authorizePermission('customers', 'update'), audit('customers', 'update'), userController.toggleCustomerBlocked);

// ─── Admin: Delivery Partners (Logistics / Orders RBAC) ──
router.get('/delivery-partners', authenticate, authorizePermission(['logistics', 'orders'], 'read'), userController.getDeliveryPartners);
router.post('/delivery-partners', authenticate, authorizePermission('logistics', 'create'), audit('logistics', 'create'), userController.addDeliveryPartner);

module.exports = router;
