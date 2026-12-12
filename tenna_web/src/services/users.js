import api from './client';

export const usersAPI = {
  getAll: (params) => api.get('/users', { params }),
  getById: (userId) => api.get(`/users/${userId}`),
  approve: (userId) => api.put(`/users/${userId}/approve`),
  freeze: (userId) => api.put(`/users/${userId}/freeze`),
  unfreeze: (userId) => api.put(`/users/${userId}/unfreeze`),
  delete: (userId) => api.delete(`/users/${userId}`),
  updateRole: (userId, role) => api.put(`/users/${userId}/role?role=${role}`),
  forcePasswordReset: (userId, password) => api.put(`/users/${userId}/force-password`, { password }),
};
