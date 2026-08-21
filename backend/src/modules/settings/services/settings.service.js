/**
 * Settings Service — MySQL (singleton settings pattern)
 */
const settingsModel = require('../models/settings.model');
const ApiError = require('../../../common/utils/ApiError');

let _cache = null;

class SettingsService {
  _bust() { _cache = null; }

  async getSettings() {
    if (_cache) return _cache;
    _cache = await settingsModel.findGlobal();
    return _cache;
  }

  async getPublicSettings() {
    const s = await this.getSettings();
    return {
      site: {
        storeName: s.site?.storeName || 'GroceryHub',
        logo: s.site?.logo || '',
        currency: s.site?.currency || 'INR',
      },
      deliveryCharge: s.deliveryCharge,
      freeDeliveryThreshold: s.freeDeliveryThreshold,
      minOrderAmount: s.minOrderAmount,
      estimatedDeliveryTime: s.estimatedDeliveryTime,
      contact: s.contact,
      social: s.social,
      deliverySlots: (s.deliverySlots || [])
        .filter((slot) => slot.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((slot) => ({
          _id: slot._id, id: slot._id,
          label: slot.label, startTime: slot.startTime, endTime: slot.endTime,
        })),
    };
  }

  async updateSettings(data) {
    const settings = await settingsModel.update(data);
    this._bust();
    return settings;
  }

  async addSlot(slot) {
    const settings = await settingsModel.addSlot(slot);
    this._bust();
    return settings;
  }

  async updateSlot(slotId, data) {
    try {
      const settings = await settingsModel.updateSlot(slotId, data);
      this._bust();
      return settings;
    } catch (err) {
      if (err.status === 404) throw ApiError.notFound(err.message);
      throw err;
    }
  }

  async deleteSlot(slotId) {
    try {
      const settings = await settingsModel.deleteSlot(slotId);
      this._bust();
      return settings;
    } catch (err) {
      if (err.status === 404) throw ApiError.notFound(err.message);
      throw err;
    }
  }

  async getActiveSlotById(slotId) {
    return settingsModel.getActiveSlotById(slotId);
  }
}

module.exports = new SettingsService();
