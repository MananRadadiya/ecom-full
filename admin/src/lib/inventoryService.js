import apiClient from '../lib/apiClient';

/**
 * Admin inventory API service.
 * Every mutation is audit-logged server-side (actor = current admin).
 */
const inventoryService = {
  stockIn: (body) => apiClient.post('/inventory/stock-in', body),
  purchase: (body) => apiClient.post('/inventory/purchase', body),
  stockOut: (body) => apiClient.post('/inventory/stock-out', body),
  damage: (body) => apiClient.post('/inventory/damage', body),
  adjustment: (body) => apiClient.post('/inventory/adjustment', body),
  transfer: (body) => apiClient.post('/inventory/transfer', body),
  logs: (params = {}) => apiClient.get('/inventory/logs', params),
  batches: (params = {}) => apiClient.get('/inventory/batches', params),
  expiring: (params = {}) => apiClient.get('/inventory/expiring', params),

  // Reused product endpoints for the overview.
  lowStock: () => apiClient.get('/products/admin/low-stock'),
  outOfStock: () => apiClient.get('/products/admin/out-of-stock'),
  products: (params = {}) => apiClient.get('/products/admin/all', params),
};

export default inventoryService;
