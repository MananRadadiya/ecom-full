const asyncHandler = require('../../../common/middleware/asyncHandler');
const settingsService = require('../services/settings.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

// Public: storefront-safe settings (delivery config, slots, contact, social)
const getPublicSettings = asyncHandler(async (req, res) => {
  const settings = await settingsService.getPublicSettings();
  ApiResponse.ok(settings, 'Settings retrieved').send(res);
});

// Admin: full settings
const getSettings = asyncHandler(async (req, res) => {
  const settings = await settingsService.getSettings();
  ApiResponse.ok(settings).send(res);
});

// Admin: update settings
const updateSettings = asyncHandler(async (req, res) => {
  const settings = await settingsService.updateSettings(req.body);
  ApiResponse.ok(settings, 'Settings updated').send(res);
});

// Admin: add a delivery slot
const addSlot = asyncHandler(async (req, res) => {
  const settings = await settingsService.addSlot(req.body);
  ApiResponse.created(settings, 'Delivery slot added').send(res);
});

// Admin: update a delivery slot
const updateSlot = asyncHandler(async (req, res) => {
  const settings = await settingsService.updateSlot(req.params.slotId, req.body);
  ApiResponse.ok(settings, 'Delivery slot updated').send(res);
});

// Admin: delete a delivery slot
const deleteSlot = asyncHandler(async (req, res) => {
  const settings = await settingsService.deleteSlot(req.params.slotId);
  ApiResponse.ok(settings, 'Delivery slot deleted').send(res);
});

module.exports = {
  getPublicSettings,
  getSettings,
  updateSettings,
  addSlot,
  updateSlot,
  deleteSlot,
};