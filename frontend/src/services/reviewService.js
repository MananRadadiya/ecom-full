// src/services/reviewService.js
import apiClient from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/constants';

/**
 * Review API service.
 * Backend now has a real PUT /reviews/:id (edit), so `update` uses it directly
 * — no more delete-and-recreate. Ownership is enforced server-side.
 */
const reviewService = {
  async getForProduct(productId, params = {}) {
    return apiClient.get(API_ENDPOINTS.PRODUCT_REVIEWS(productId), params);
  },
  async create(data) {
    // data: { product, rating, title, comment }
    return apiClient.post(API_ENDPOINTS.REVIEWS, data);
  },
  async update(reviewId, data) {
    return apiClient.put(`${API_ENDPOINTS.REVIEWS}/${reviewId}`, data);
  },
  async remove(reviewId) {
    return apiClient.delete(`${API_ENDPOINTS.REVIEWS}/${reviewId}`);
  },
  async voteHelpful(reviewId) {
    return apiClient.post(`${API_ENDPOINTS.REVIEWS}/${reviewId}/helpful`);
  },
};

export default reviewService;