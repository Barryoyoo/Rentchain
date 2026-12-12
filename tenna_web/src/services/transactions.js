import api from './client';

export const transactionsAPI = {
  getAll: (params) => api.get('/transactions', { params }),
  getById: (transactionId) => api.get(`/transactions/${transactionId}`),
  create: (transactionData) => api.post('/transactions', transactionData),
  getMyTransactions: () => api.get('/transactions/me'),
  payRent: (data, idempotencyKey) => api.post('/transactions/me', data, {
    headers: { 'x-idempotency-key': idempotencyKey || (`idemp_pay_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`) }
  }),
  payReal: (data, idempotencyKey) => api.post('/tenants/me/pay', data, {
    headers: { 'x-idempotency-key': idempotencyKey || (`idemp_stk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`) }
  }),
  verify: (transactionId) => api.put(`/transactions/${transactionId}/verify`),
};
