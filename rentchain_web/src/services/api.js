import axios from 'axios';

const getBackendURL = () => {
  let url = import.meta.env.VITE_BACKEND_URL;
  const { hostname, protocol } = window.location;
  
  if (url && (url.includes('localhost') || url.includes('127.0.0.1')) && hostname !== 'localhost' && hostname !== '127.0.0.1') {
    url = null;
  }
  
  if (url) return url;
  
  if (import.meta.env.DEV || hostname.includes('localhost') || hostname === '127.0.0.1') {
    const parts = hostname.split('.');
    let baseHost = hostname;
    const isIP = /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/;
    
    if (parts.length > 1) {
      const potentialIP = parts.slice(-4).join('.');
      if (isIP.test(potentialIP)) {
        baseHost = potentialIP;
      } else if (parts.includes('localhost')) {
        baseHost = 'localhost';
      }
    }
    return `${protocol}//${baseHost}:8080`;
  }
  return `${protocol}//${hostname}`;
};

const API_URL = getBackendURL();

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Multi-tenant interceptor: Injects the current subdomain into all requests
api.interceptors.request.use((config) => {
  const hostname = window.location.hostname;
  const parts = hostname.split('.');
  
  const isIP = /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(hostname);
  let subdomain = null;
  
  if (!isIP) {
    if (hostname.includes('localhost') && parts.length > 1) {
      subdomain = parts[0];
    } else if (!hostname.includes('localhost') && parts.length >= 3) {
      subdomain = parts[0];
    }
  }

  if (subdomain && subdomain !== 'www') {
    config.headers['x-subdomain'] = subdomain;
  }
  
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Auth API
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

// Users API
export const usersAPI = {
  getAll: (params) => api.get('/users', { params }),
  getById: (userId) => api.get(`/users/${userId}`),
  approve: (userId) => api.put(`/users/${userId}/approve`),
  freeze: (userId) => api.put(`/users/${userId}/freeze`),
  unfreeze: (userId) => api.put(`/users/${userId}/unfreeze`),
  delete: (userId) => api.delete(`/users/${userId}`),
  updateRole: (userId, role) => api.put(`/users/${userId}/role?role=${role}`),
  forcePasswordReset: (userId, password) => api.put(`/users/${userId}/force-password`, { password }),
};

// Properties API
export const propertiesAPI = {
  getAll: (params) => api.get('/properties', { params }),
  getById: (propertyId) => api.get(`/properties/${propertyId}`),
  create: (propertyData) => api.post('/properties', propertyData),
  update: (propertyId, propertyData) => api.put(`/properties/${propertyId}`, propertyData),
  delete: (propertyId) => api.delete(`/properties/${propertyId}`),
};

// Tenants API
export const tenantsAPI = {
  getAll: (params) => api.get('/tenants', { params }),
  getById: (tenantId) => api.get(`/tenants/${tenantId}`),
  create: (tenantData) => api.post('/tenants', tenantData),
  update: (tenantId, tenantData) => api.put(`/tenants/${tenantId}`, tenantData),
  delete: (tenantId) => api.delete(`/tenants/${tenantId}`),
  getMe: () => api.get('/tenants/me'),
  sendBill: (tenantId) => api.post(`/tenants/${tenantId}/send-bill`),
};

// Transactions API
export const transactionsAPI = {
  getAll: (params) => api.get('/transactions', { params }),
  getById: (transactionId) => api.get(`/transactions/${transactionId}`),
  create: (transactionData) => api.post('/transactions', transactionData),
  getMyTransactions: () => api.get('/transactions/me'),
  payRent: (data) => api.post('/transactions/me', data),
  payReal: (data) => api.post('/tenants/me/pay', data),
  verify: (transactionId) => api.put(`/transactions/${transactionId}/verify`),
};

// Notifications API
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
};


// Verifications API
export const verificationsAPI = {
  getAll: (params) => api.get('/verifications', { params }),
  request: (propertyId) => api.post('/verifications', { property_id: propertyId }),
  approve: (verificationId) => api.put(`/verifications/${verificationId}/approve`),
  reject: (verificationId) => api.put(`/verifications/${verificationId}/reject`),
};

// Analytics API
export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getPropertyAnalytics: (propertyId) => api.get(`/analytics/properties/${propertyId}`),
};

// Communities API
export const communitiesAPI = {
  getAll: () => api.get('/communities'),
  getById: (communityId) => api.get(`/communities/${communityId}`),
  create: (communityData) => api.post('/communities', communityData),
  addMaintenance: (communityId, data) =>
    api.post(`/communities/${communityId}/maintenance?title=${data.title}&description=${data.description}&priority=${data.priority}`),
  submitRequest: (data) => api.post('/maintenance', data),
  getMyRequests: () => api.get('/maintenance/me'),
  getAllRequests: () => api.get('/maintenance'),
};

// Audit Logs API
export const auditLogsAPI = {
  getAll: (params) => api.get('/audit-logs', { params }),
};

// Files API
export const filesAPI = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

// Settings API
export const settingsAPI = {
  getAgency: (companyId) => api.get('/settings/agency', { params: { company_id: companyId } }),
  updateAgency: (data) => api.put('/settings/agency', data),
  getSystem: () => api.get('/settings/system'),
  updateSystem: (data) => api.put('/settings/system', data),
};

// Public API
export const publicAPI = {
  getProperties: (params = {}) => api.get('/public/properties', { params }),
  getProperty: (id) => api.get(`/public/properties/${id}`),
  getSubdomain: (subdomain) => api.get(`/public/subdomain/${subdomain}`),
  subscribe: (email) => api.post('/public/subscribe', { email }),
  submitInquiry: (data) => api.post('/public/inquiries', data),
};

export default api;
