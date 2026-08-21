import api from './client';

export const propertiesAPI = {
  getAll: (params: any) => api.get('/properties', { params }),
  getById: (propertyId: any) => api.get(`/properties/${propertyId}`),
  create: (propertyData: any) => api.post('/properties', propertyData),
  update: (propertyId: any, propertyData: any) => api.put(`/properties/${propertyId}`, propertyData),
  delete: (propertyId: any) => api.delete(`/properties/${propertyId}`),
};
