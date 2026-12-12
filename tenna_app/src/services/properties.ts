import api from './client';

export const propertiesAPI = {
  getAll: async (params: any = {}) => {
    const res = await api.get('/properties', { params });
    if (res.data && !Array.isArray(res.data) && Array.isArray((res.data as any).data)) {
      const arr: any = (res.data as any).data;
      arr.pagination = (res.data as any).pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
  getById: (propertyId: any) => api.get(`/properties/${propertyId}`),
  create: (propertyData: any) => api.post('/properties', propertyData),
  update: (propertyId: any, propertyData: any) => api.put(`/properties/${propertyId}`, propertyData),
  delete: (propertyId: any) => api.delete(`/properties/${propertyId}`),
};
