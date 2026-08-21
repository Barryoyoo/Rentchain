import api from './client';

export const bookingsAPI = {
  create: (data: any) => api.post('/bookings', data),
  checkAvailability: (params: any) => api.get('/bookings/check-availability', { params }),
  getAll: (params: any = {}) => api.get('/bookings', { params }),
  getById: (id: any) => api.get(`/bookings/${id}`),
  confirm: (id: any) => api.put(`/bookings/${id}/confirm`),
  cancel: (id: any) => api.put(`/bookings/${id}/cancel`),
};
