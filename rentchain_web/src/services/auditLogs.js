import api from './client';

export const auditLogsAPI = {
  getAll: (params) => api.get('/audit-logs', { params }),
};
