import apiClient from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/constants';

const wishlistService = {
  async getWishlist() {
    return apiClient.get(API_ENDPOINTS.WISHLIST);
  },

  async addItem(productId) {
    return apiClient.post(API_ENDPOINTS.ADD_TO_WISHLIST, { productId });
  },

  async removeItem(productId) {
    return apiClient.delete(API_ENDPOINTS.REMOVE_FROM_WISHLIST(productId));
  },
};

export default wishlistService;
