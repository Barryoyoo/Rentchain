import api from './client';

export const bookingsAPI = {
  create: (data, idempotencyKey) => api.post('/bookings', data, {
    headers: { 'x-idempotency-key': idempotencyKey || (`idemp_bkg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`) }
  }),
  checkAvailability: (params) => api.get('/bookings/check-availability', { params }),
  getAll: (params = {}) => api.get('/bookings', { params }),
  getById: (id) => api.get(`/bookings/${id}`),
  confirm: (id) => api.put(`/bookings/${id}/confirm`),
  cancel: (id) => api.put(`/bookings/${id}/cancel`),
};
