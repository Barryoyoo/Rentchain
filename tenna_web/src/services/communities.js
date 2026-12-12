import api from './client';

export const communitiesAPI = {
  getAll: () => api.get('/communities'),
  getById: (communityId) => api.get(`/communities/${communityId}`),
  create: (communityData) => api.post('/communities', communityData),
  addMaintenance: (communityId, data) =>
    api.post(`/communities/${communityId}/maintenance?title=${data.title}&description=${data.description}&priority=${data.priority}`),
  submitRequest: (data) => api.post('/maintenance', data),
  getMyRequests: () => api.get('/maintenance/me'),
  getAllRequests: () => api.get('/maintenance'),
};
