import apiClient from '../lib/apiClient';

/**
 * Admin offer API service.
 */
const offerService = {
  list: (params = {}) => apiClient.get('/offers', params),
  active: () => apiClient.get('/offers/active'),
  get: (id) => apiClient.get(`/offers/${id}`),
  create: (body) => apiClient.post('/offers', body),
  update: (id, body) => apiClient.put(`/offers/${id}`, body),
  toggle: (id) => apiClient.patch(`/offers/${id}/toggle`),
  remove: (id) => apiClient.delete(`/offers/${id}`),
};

export default offerService;


