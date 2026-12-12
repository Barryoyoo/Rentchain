import api from './client';

export const propertiesAPI = {
  getAll: async (params) => {
    const res = await api.get('/properties', { params });
    if (res.data && !Array.isArray(res.data) && Array.isArray(res.data.data)) {
      const arr = res.data.data;
      arr.pagination = res.data.pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
  getById: (propertyId) => api.get(`/properties/${propertyId}`),
  create: (propertyData) => api.post('/properties', propertyData),
  update: (propertyId, propertyData) => api.put(`/properties/${propertyId}`, propertyData),
  delete: (propertyId) => api.delete(`/properties/${propertyId}`),
};
