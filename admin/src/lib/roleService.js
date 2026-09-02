import apiClient from '../lib/apiClient';

/**
 * Admin services for roles, permissions, staff, and audit log.
 */
export const roleService = {
  list: () => apiClient.get('/roles'),
  matrix: () => apiClient.get('/roles/matrix'),
  get: (id) => apiClient.get(`/roles/${id}`),
  create: (body) => apiClient.post('/roles', body),
  update: (id, body) => apiClient.put(`/roles/${id}`, body),
  remove: (id) => apiClient.delete(`/roles/${id}`),
  assign: (userId, roleId) => apiClient.post('/roles/assign', { userId, roleId }),
  staffList: () => apiClient.get('/roles/staff'),
  createStaff: (body) => apiClient.post('/roles/staff', body),
};

export const auditService = {
  logs: (params = {}) => apiClient.get('/audit', params),
};

export default roleService;
