import api from './client';

export const transactionsAPI = {
  getAll: (params: any) => api.get('/transactions', { params }),
  getById: (transactionId: any) => api.get(`/transactions/${transactionId}`),
  create: (transactionData: any) => api.post('/transactions', transactionData),
  getMyTransactions: () => api.get('/transactions/me'),
  payRent: (data: any) => api.post('/transactions/me', data),
  payReal: (data: any) => api.post('/tenants/me/pay', data),
  verify: (transactionId: any) => api.put(`/transactions/${transactionId}/verify`),
};
