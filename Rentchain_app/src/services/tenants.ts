import api from './client';

export const tenantsAPI = {
  getAll: (params: any) => api.get('/tenants', { params }),
  getById: (tenantId: any) => api.get(`/tenants/${tenantId}`),
  create: (tenantData: any) => api.post('/tenants', tenantData),
  update: (tenantId: any, tenantData: any) => api.put(`/tenants/${tenantId}`, tenantData),
  delete: (tenantId: any) => api.delete(`/tenants/${tenantId}`),
  getMe: () => api.get('/tenants/me'),
  sendBill: (tenantId: any) => api.post(`/tenants/${tenantId}/send-bill`),
};
