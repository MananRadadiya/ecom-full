import apiClient from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/constants';


const cartService = {
  async getCart() {
    return apiClient.get(API_ENDPOINTS.CART);
  },

  async addItem(productId, quantity = 1, variantId) {
    return apiClient.post(API_ENDPOINTS.ADD_TO_CART, {
      productId,
      quantity,
      variantId: variantId || null,
    });
  },

  async updateItem(itemId, quantity) {
    return apiClient.put(API_ENDPOINTS.UPDATE_CART_ITEM(itemId), { quantity });
  },

  async removeItem(itemId) {
    return apiClient.delete(API_ENDPOINTS.REMOVE_CART_ITEM(itemId));
  },

  async clearCart() {
    return apiClient.delete(API_ENDPOINTS.CLEAR_CART);
  },

  async saveForLater(itemId) {
    return apiClient.post(API_ENDPOINTS.SAVE_FOR_LATER(itemId));
  },

  async moveToCart(savedId) {
    return apiClient.post(API_ENDPOINTS.MOVE_TO_CART(savedId));
  },

  async removeSaved(savedId) {
    return apiClient.delete(API_ENDPOINTS.REMOVE_SAVED(savedId));
  },

  async applyCoupon(couponCode) {
    return apiClient.post(API_ENDPOINTS.APPLY_COUPON, { couponCode });
  },

  async removeCoupon() {
    return apiClient.delete(API_ENDPOINTS.REMOVE_COUPON);
  },

  async applyOffer(offerId) {
    return apiClient.post(API_ENDPOINTS.APPLY_OFFER, { offerId });
  },

  async removeOffer() {
    return apiClient.delete(API_ENDPOINTS.REMOVE_OFFER);
  },
};

export default cartService;