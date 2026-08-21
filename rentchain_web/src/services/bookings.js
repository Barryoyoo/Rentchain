import api from './client';

export const bookingsAPI = {
  create: (data) => api.post('/bookings', data),
  checkAvailability: (params) => api.get('/bookings/check-availability', { params }),
  getAll: (params = {}) => api.get('/bookings', { params }),
  getById: (id) => api.get(`/bookings/${id}`),
  confirm: (id) => api.put(`/bookings/${id}/confirm`),
  cancel: (id) => api.put(`/bookings/${id}/cancel`),
};
