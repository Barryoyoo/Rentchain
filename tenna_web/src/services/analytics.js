import api from './client';

export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getPropertyAnalytics: (propertyId) => api.get(`/analytics/properties/${propertyId}`),
};
