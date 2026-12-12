import api from './client';

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  loginWith2FA: (email, password, code) => api.post('/auth/login-2fa', { email, password, code }),
  register: (userData) => api.post('/auth/register', userData),
  registerLandlord: (data) => api.post('/auth/register-landlord', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  refresh: () => api.post('/auth/refresh'),
  changePassword: (data) => api.post('/auth/password', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, newPassword) => api.post('/auth/reset-password', { token, newPassword }),
  setup2FA: () => api.post('/auth/2fa/setup'),
  verify2FA: (code) => api.post('/auth/2fa/verify', { code }),
  disable2FA: (code) => api.post('/auth/2fa/disable', { code }),
};
