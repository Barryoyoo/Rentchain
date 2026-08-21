import api from './client';

export const communitiesAPI = {
  getAll: () => api.get('/communities'),
  getById: (communityId: any) => api.get(`/communities/${communityId}`),
  create: (communityData: any) => api.post('/communities', communityData),
  addMaintenance: (communityId: any, data: any) =>
    api.post(`/communities/${communityId}/maintenance?title=${data.title}&description=${data.description}&priority=${data.priority}`),
  submitRequest: (data: any) => api.post('/maintenance', data),
  getMyRequests: () => api.get('/maintenance/me'),
  getAllRequests: () => api.get('/maintenance'),
};
