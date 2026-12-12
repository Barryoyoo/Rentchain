import api from './client';

export const usersAPI = {
  getAll: async (params: any = {}) => {
    const res = await api.get('/users', { params });
    if (res.data && !Array.isArray(res.data) && Array.isArray((res.data as any).data)) {
      const arr: any = (res.data as any).data;
      arr.pagination = (res.data as any).pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
  getById: (userId: any) => api.get(`/users/${userId}`),
  approve: (userId: any) => api.put(`/users/${userId}/approve`),
  freeze: (userId: any) => api.put(`/users/${userId}/freeze`),
  unfreeze: (userId: any) => api.put(`/users/${userId}/unfreeze`),
  delete: (userId: any) => api.delete(`/users/${userId}`),
  updateRole: (userId: any, role: any) => api.put(`/users/${userId}/role?role=${role}`),
  forcePasswordReset: (userId: any, password: any) => api.put(`/users/${userId}/force-password`, { password }),
};
