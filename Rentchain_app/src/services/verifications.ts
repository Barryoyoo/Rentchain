import api from './client';

export const verificationsAPI = {
  getAll: (params: any) => api.get('/verifications', { params }),
  request: (propertyId: any) => api.post('/verifications', { property_id: propertyId }),
  approve: (verificationId: any) => api.put(`/verifications/${verificationId}/approve`),
  reject: (verificationId: any) => api.put(`/verifications/${verificationId}/reject`),
};
