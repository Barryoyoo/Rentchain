import api from './client';

export const publicAPI = {
  getProperties: async (params: any = {}) => {
    const res = await api.get('/public/properties', { params });
    if (res.data && !Array.isArray(res.data) && Array.isArray((res.data as any).data)) {
      const arr: any = (res.data as any).data;
      arr.pagination = (res.data as any).pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
  getProperty: (id: any) => api.get(`/public/properties/${id}`),
  getSubdomain: (subdomain: any) => api.get(`/public/subdomain/${subdomain}`),
  subscribe: (email: any) => api.post('/public/subscribe', { email }),
  submitInquiry: (data: any) => api.post('/public/inquiries', data),
};
