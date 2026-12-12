import api from './client';

export const transactionsAPI = {
  getAll: async (params: any = {}) => {
    const res = await api.get('/transactions', { params });
    if (res.data && !Array.isArray(res.data) && Array.isArray((res.data as any).data)) {
      const arr: any = (res.data as any).data;
      arr.pagination = (res.data as any).pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
  getById: (transactionId: any) => api.get(`/transactions/${transactionId}`),
  create: (transactionData: any) => api.post('/transactions', transactionData),
  getMyTransactions: async () => {
    const res = await api.get('/transactions/me');
    if (res.data && !Array.isArray(res.data) && Array.isArray((res.data as any).data)) {
      const arr: any = (res.data as any).data;
      arr.pagination = (res.data as any).pagination;
      res.data = arr;
    } else if (!Array.isArray(res.data)) {
      res.data = [];
    }
    return res;
  },
  payRent: (data: any, idempotencyKey?: string) => api.post('/transactions/me', data, {
    headers: { 'x-idempotency-key': idempotencyKey || (`idemp_pay_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`) }
  }),
  payReal: (data: any, idempotencyKey?: string) => api.post('/tenants/me/pay', data, {
    headers: { 'x-idempotency-key': idempotencyKey || (`idemp_stk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`) }
  }),
  verify: (transactionId: any) => api.put(`/transactions/${transactionId}/verify`),
};
