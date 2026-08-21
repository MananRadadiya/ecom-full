import apiClient from '@/lib/apiClient';

const offerService = {
  // Active offers (server filters by time window, so expired offers never appear).
  async getActive() {
    return apiClient.get('/offers/active');
  },
  async getById(id) {
    return apiClient.get(`/offers/${id}`);
  },
  async getFlashSaleProducts(offerId, limit = 10) {
    return apiClient.get(`/offers/${offerId}/products`, { limit });
  },
};

export default offerService;
