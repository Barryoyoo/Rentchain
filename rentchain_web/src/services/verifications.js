import api from './client';

export const verificationsAPI = {
  getAll: (params) => api.get('/verifications', { params }),
  request: (propertyId) => api.post('/verifications', { property_id: propertyId }),
  approve: (verificationId) => api.put(`/verifications/${verificationId}/approve`),
  reject: (verificationId) => api.put(`/verifications/${verificationId}/reject`),
};
