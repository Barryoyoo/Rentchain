import api from './client';

export const publicAPI = {
  getProperties: (params = {}) => api.get('/public/properties', { params }),
  getProperty: (id) => api.get(`/public/properties/${id}`),
  getSubdomain: (subdomain) => api.get(`/public/subdomain/${subdomain}`),
  subscribe: (email) => api.post('/public/subscribe', { email }),
  submitInquiry: (data) => api.post('/public/inquiries', data),
};
