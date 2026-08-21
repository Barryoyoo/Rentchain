import api from './client';

export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id: any) => api.put(`/notifications/${id}/read`),
};
