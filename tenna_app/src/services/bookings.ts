import api from './client';

export const bookingsAPI = {
  create: (data: any) => api.post('/bookings', data),
  checkAvailability: (params: any) => api.get('/bookings/check-availability', { params }),
  getAll: async (params: any = {}) => {
    const res = await api.get('/bookings', { params });
    if (res.data && !Array.isArray(res.data) && Array.isArray((res.data as any).data)) {
      const arr: any = (res.data as any).data;
      arr.pagination = (res.data as any).pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
  getById: (id: any) => api.get(`/bookings/${id}`),
  confirm: (id: any) => api.put(`/bookings/${id}/confirm`),
  cancel: (id: any) => api.put(`/bookings/${id}/cancel`),
};
