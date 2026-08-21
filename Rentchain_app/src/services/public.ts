import api from './client';

export const publicAPI = {
  getProperties: (params: any = {}) => api.get('/public/properties', { params }),
  getProperty: (id: any) => api.get(`/public/properties/${id}`),
  getSubdomain: (subdomain: any) => api.get(`/public/subdomain/${subdomain}`),
  subscribe: (email: any) => api.post('/public/subscribe', { email }),
  submitInquiry: (data: any) => api.post('/public/inquiries', data),
};
