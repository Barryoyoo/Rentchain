import api from './client';

export const usersAPI = {
  getAll: (params: any) => api.get('/users', { params }),
  getById: (userId: any) => api.get(`/users/${userId}`),
  approve: (userId: any) => api.put(`/users/${userId}/approve`),
  freeze: (userId: any) => api.put(`/users/${userId}/freeze`),
  unfreeze: (userId: any) => api.put(`/users/${userId}/unfreeze`),
  delete: (userId: any) => api.delete(`/users/${userId}`),
  updateRole: (userId: any, role: any) => api.put(`/users/${userId}/role?role=${role}`),
  forcePasswordReset: (userId: any, password: any) => api.put(`/users/${userId}/force-password`, { password }),
};
