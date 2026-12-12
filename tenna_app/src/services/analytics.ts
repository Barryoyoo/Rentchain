import api from './client';

export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getPropertyAnalytics: (propertyId: any) => api.get(`/analytics/properties/${propertyId}`),
};
