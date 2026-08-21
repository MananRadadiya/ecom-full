import apiClient from '../lib/apiClient';

const reportService = {
  sales: (params = {}) => apiClient.get('/reports/sales', params),
  salesTrend: (params = {}) => apiClient.get('/reports/sales/trend', params),
  products: (params = {}) => apiClient.get('/reports/products', params),
  categories: (params = {}) => apiClient.get('/reports/categories', params),
  orders: (params = {}) => apiClient.get('/reports/orders', params),
  customers: (params = {}) => apiClient.get('/reports/customers', params),
  inventory: (params = {}) => apiClient.get('/reports/inventory', params),
  coupons: (params = {}) => apiClient.get('/reports/coupons', params),
  tax: (params = {}) => apiClient.get('/reports/tax', params),
};

export default reportService;


