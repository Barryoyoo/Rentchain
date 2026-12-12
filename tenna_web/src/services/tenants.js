import api from './client';

export const tenantsAPI = {
  getAll: (params) => api.get('/tenants', { params }),
  getById: (tenantId) => api.get(`/tenants/${tenantId}`),
  create: (tenantData) => api.post('/tenants', tenantData),
  update: (tenantId, tenantData) => api.put(`/tenants/${tenantId}`, tenantData),
  delete: (tenantId) => api.delete(`/tenants/${tenantId}`),
  getMe: () => api.get('/tenants/me'),
  sendBill: (tenantId) => api.post(`/tenants/${tenantId}/send-bill`),
  acceptAgreement: () => api.post('/tenants/accept-agreement'),
};
