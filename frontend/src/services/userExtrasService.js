// src/services/userExtrasService.js
import apiClient from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/constants';

/**
 * Notification preferences + saved payment methods.
 * Verified against backend user.route.js.
 */
const userExtrasService = {
  // Notification preferences
  async getNotificationPrefs() {
    return apiClient.get(API_ENDPOINTS.NOTIFICATION_PREFS);
  },
  async updateNotificationPrefs(prefs) {
    return apiClient.put(API_ENDPOINTS.NOTIFICATION_PREFS, prefs);
  },

  // Saved payment methods (safe metadata only — no raw card data)
  async getSavedPayments() {
    return apiClient.get(API_ENDPOINTS.SAVED_PAYMENTS);
  },
  async addSavedPayment(data) {
    return apiClient.post(API_ENDPOINTS.SAVED_PAYMENTS, data);
  },
  async removeSavedPayment(id) {
    return apiClient.delete(API_ENDPOINTS.SAVED_PAYMENT_BY_ID(id));
  },
};

export default userExtrasService;
