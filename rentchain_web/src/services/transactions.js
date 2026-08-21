import api from './client';

export const transactionsAPI = {
  getAll: (params) => api.get('/transactions', { params }),
  getById: (transactionId) => api.get(`/transactions/${transactionId}`),
  create: (transactionData) => api.post('/transactions', transactionData),
  getMyTransactions: () => api.get('/transactions/me'),
  payRent: (data) => api.post('/transactions/me', data),
  payReal: (data) => api.post('/tenants/me/pay', data),
  verify: (transactionId) => api.put(`/transactions/${transactionId}/verify`),
};
