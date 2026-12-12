import api from './client';

export const tenantsAPI = {
  getAll: async (params: any = {}) => {
    const res = await api.get('/tenants', { params });
    if (res.data && !Array.isArray(res.data) && Array.isArray((res.data as any).data)) {
      const arr: any = (res.data as any).data;
      arr.pagination = (res.data as any).pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
  getById: (tenantId: any) => api.get(`/tenants/${tenantId}`),
  create: (tenantData: any) => api.post('/tenants', tenantData),
  update: (tenantId: any, tenantData: any) => api.put(`/tenants/${tenantId}`, tenantData),
  delete: (tenantId: any) => api.delete(`/tenants/${tenantId}`),
  getMe: () => api.get('/tenants/me'),
  sendBill: (tenantId: any) => api.post(`/tenants/${tenantId}/send-bill`),
  acceptAgreement: () => api.post('/tenants/accept-agreement'),
};
