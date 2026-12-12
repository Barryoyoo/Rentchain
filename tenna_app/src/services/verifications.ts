import api from './client';

export const verificationsAPI = {
  getAll: async (params: any = {}) => {
    const res = await api.get('/verifications', { params });
    if (res.data && !Array.isArray(res.data) && Array.isArray((res.data as any).data)) {
      const arr: any = (res.data as any).data;
      arr.pagination = (res.data as any).pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
  request: (propertyId: any) => api.post('/verifications', { property_id: propertyId }),
  approve: (verificationId: any) => api.put(`/verifications/${verificationId}/approve`),
  reject: (verificationId: any) => api.put(`/verifications/${verificationId}/reject`),
};
