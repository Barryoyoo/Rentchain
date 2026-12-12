import api from './client';

export const auditLogsAPI = {
  getAll: async (params: any = {}) => {
    const res = await api.get('/audit-logs', { params });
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
