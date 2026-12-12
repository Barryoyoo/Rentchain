import api from './client';

export const communitiesAPI = {
  getAll: async () => {
    const res = await api.get('/communities');
    if (res.data && !Array.isArray(res.data) && Array.isArray((res.data as any).data)) {
      const arr: any = (res.data as any).data;
      arr.pagination = (res.data as any).pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
  getById: (communityId: any) => api.get(`/communities/${communityId}`),
  create: (communityData: any) => api.post('/communities', communityData),
  addMaintenance: (communityId: any, data: any) =>
    api.post(`/communities/${communityId}/maintenance?title=${data.title}&description=${data.description}&priority=${data.priority}`),
  submitRequest: (data: any) => api.post('/maintenance', data),
  getMyRequests: async () => {
    const res = await api.get('/maintenance/me');
    if (res.data && !Array.isArray(res.data) && Array.isArray((res.data as any).data)) {
      const arr: any = (res.data as any).data;
      arr.pagination = (res.data as any).pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
  getAllRequests: async () => {
    const res = await api.get('/maintenance');
    if (res.data && !Array.isArray(res.data) && Array.isArray((res.data as any).data)) {
      const arr: any = (res.data as any).data;
      arr.pagination = (res.data as any).pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
};
