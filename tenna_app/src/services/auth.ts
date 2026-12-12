import api from './client';

export const authAPI = {
  login: (email: any, password: any) => api.post('/auth/login', { email, password }),
  loginWith2FA: (email: any, password: any, code: any) => api.post('/auth/login-2fa', { email, password, code }),
  register: (userData: any) => api.post('/auth/register', userData),
  registerLandlord: (data: any) => api.post('/auth/register-landlord', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  refresh: () => api.post('/auth/refresh'),
  changePassword: (data: any) => api.post('/auth/password', data),
  forgotPassword: (email: any) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token: any, newPassword: any) => api.post('/auth/reset-password', { token, newPassword }),
  setup2FA: () => api.post('/auth/2fa/setup'),
  verify2FA: (code: any) => api.post('/auth/2fa/verify', { code }),
  disable2FA: (code: any) => api.post('/auth/2fa/disable', { code }),
  deleteAccount: () => api.delete('/auth/me'),
};
