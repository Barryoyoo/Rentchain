import api from './client';

export const propertiesAPI = {
  getAll: (params) => api.get('/properties', { params }),
  getById: (propertyId) => api.get(`/properties/${propertyId}`),
  create: (propertyData) => api.post('/properties', propertyData),
  update: (propertyId, propertyData) => api.put(`/properties/${propertyId}`, propertyData),
  delete: (propertyId) => api.delete(`/properties/${propertyId}`),
};
