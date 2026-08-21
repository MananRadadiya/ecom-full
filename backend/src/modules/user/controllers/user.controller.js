const asyncHandler = require('../../../common/middleware/asyncHandler');
const userService = require('../services/user.service');
const ApiResponse = require('../../../common/utils/ApiResponse');
const { clearAuthCookies } = require('../../../common/utils/jwt');

// ─── Customer Profile ─────────────────────────────────
const getProfile = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user.id);
  ApiResponse.ok(user).send(res);
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user.id, req.body);
  ApiResponse.ok(user, 'Profile updated').send(res);
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await userService.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
  ApiResponse.ok(null, result.message).send(res);
});

const deleteAccount = asyncHandler(async (req, res) => {
  const result = await userService.deleteUserAccount(req.user.id);
  clearAuthCookies(res);
  ApiResponse.ok(null, result.message).send(res);
});

// ─── Notification preferences ─────────────────────────
const getNotificationPrefs = asyncHandler(async (req, res) => {
  const prefs = await userService.getNotificationPrefs(req.user.id);
  ApiResponse.ok(prefs).send(res);
});

const updateNotificationPrefs = asyncHandler(async (req, res) => {
  const prefs = await userService.updateNotificationPrefs(req.user.id, req.body);
  ApiResponse.ok(prefs, 'Preferences updated').send(res);
});

// ─── Saved payments ───────────────────────────────────
const getSavedPayments = asyncHandler(async (req, res) => {
  const payments = await userService.getSavedPayments(req.user.id);
  ApiResponse.ok(payments).send(res);
});

const addSavedPayment = asyncHandler(async (req, res) => {
  const payments = await userService.addSavedPayment(req.user.id, req.body);
  ApiResponse.created(payments, 'Payment method saved').send(res);
});

const removeSavedPayment = asyncHandler(async (req, res) => {
  const payments = await userService.removeSavedPayment(req.user.id, req.params.paymentId);
  ApiResponse.ok(payments, 'Payment method removed').send(res);
});

// ─── Addresses ────────────────────────────────────────
const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await userService.getAddresses(req.user.id);
  ApiResponse.ok(addresses).send(res);
});

const addAddress = asyncHandler(async (req, res) => {
  const addresses = await userService.addAddress(req.user.id, req.body);
  ApiResponse.created(addresses, 'Address added').send(res);
});

const updateAddress = asyncHandler(async (req, res) => {
  const addresses = await userService.updateAddress(req.user.id, req.params.addressId, req.body);
  ApiResponse.ok(addresses, 'Address updated').send(res);
});

const removeAddress = asyncHandler(async (req, res) => {
  const addresses = await userService.removeAddress(req.user.id, req.params.addressId);
  ApiResponse.ok(addresses, 'Address removed').send(res);
});

// ─── Admin: Customer Management ───────────────────────
const getCustomers = asyncHandler(async (req, res) => {
  const { customers, meta } = await userService.getCustomers(req.query);
  ApiResponse.ok(customers, 'Customers retrieved', meta).send(res);
});

const exportCustomers = asyncHandler(async (req, res) => {
  // Fetch all customers without limit
  const { customers } = await userService.getCustomers({ ...req.query, limit: 10000 });

  const headers = ['Name', 'Email', 'Mobile', 'Role', 'Status', 'Registered At'];
  const rows = customers.map(c => [
    c.name,
    c.email,
    c.mobile || 'N/A',
    c.role,
    c.status,
    new Date(c.createdAt).toISOString()
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="customers_export.csv"');
  res.send(csvContent);
});

const getDeliveryPartners = asyncHandler(async (req, res) => {
  const { partners, meta } = await userService.getDeliveryPartners(req.query);
  ApiResponse.ok(partners, 'Delivery partners retrieved', meta).send(res);
});

const addDeliveryPartner = asyncHandler(async (req, res) => {
  const partner = await userService.addDeliveryPartner(req.body);
  ApiResponse.created(partner, 'Delivery partner added successfully').send(res);
});

const getCustomerById = asyncHandler(async (req, res) => {
  const customer = await userService.getCustomerById(req.params.id);
  ApiResponse.ok(customer).send(res);
});

const toggleCustomerActive = asyncHandler(async (req, res) => {
  const customer = await userService.toggleCustomerActive(req.params.id);
  ApiResponse.ok(customer, `Customer status changed to ${customer.status}`).send(res);
});

const toggleCustomerBlocked = asyncHandler(async (req, res) => {
  const customer = await userService.toggleCustomerBlocked(req.params.id);
  ApiResponse.ok(customer, `Customer status changed to ${customer.status}`).send(res);
});

const getCustomerStats = asyncHandler(async (req, res) => {
  const stats = await userService.getCustomerStats();
  ApiResponse.ok(stats).send(res);
});

module.exports = {
  getProfile, updateProfile, changePassword, deleteAccount,
  getNotificationPrefs, updateNotificationPrefs,
  getSavedPayments, addSavedPayment, removeSavedPayment,
  getAddresses, addAddress, updateAddress, removeAddress,
  getCustomers, exportCustomers, getCustomerById, toggleCustomerActive, toggleCustomerBlocked, getCustomerStats, getDeliveryPartners, addDeliveryPartner
};
