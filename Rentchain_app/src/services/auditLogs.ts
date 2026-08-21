import api from './client';

export const auditLogsAPI = {
  getAll: (params: any) => api.get('/audit-logs', { params }),
};
