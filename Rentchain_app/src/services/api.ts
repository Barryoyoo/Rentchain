import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const getBackendURL = () => {
  // If we have an explicit ENV var
  if (process.env.EXPO_PUBLIC_BACKEND_URL) {
    return process.env.EXPO_PUBLIC_BACKEND_URL;
  }
  
  // In development, resolve the local IP address
  if (__DEV__) {
    const hostUri = Constants?.expoConfig?.hostUri;
    if (hostUri) {
      const hostIp = hostUri.split(':')[0];
      return `http://${hostIp}:8000`;
    }
    // Fallbacks for simulators
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:8000';
    }
    return 'http://localhost:8000';
  }
  
  // Production fallback
  return 'https://api.rentchain.co';
};

const API_URL = getBackendURL();

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Multi-tenant interceptor: Injects the current subdomain and token into all requests
api.interceptors.request.use(async (config) => {
  try {
    const subdomain = await SecureStore.getItemAsync('rentchain_subdomain');
    if (subdomain && subdomain !== 'www') {
      config.headers['x-subdomain'] = subdomain;
    }
    
    // Also attach JWT if available (web uses cookies, but React Native usually uses Authorization header, 
    // unless the backend specifically expects cookies and we manage the cookie jar)
    // NOTE: If the backend exclusively relies on cookies, we might need to handle Set-Cookie manually
    const token = await SecureStore.getItemAsync('rentchain_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  } catch (error) {
    console.warn('Error reading from SecureStore in interceptor', error);
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Auth API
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
};

// Users API
export const usersAPI = {
  getAll: (params: any) => api.get('/users', { params }),
  getById: (userId: any) => api.get(`/users/${userId}`),
  approve: (userId: any) => api.put(`/users/${userId}/approve`),
  freeze: (userId: any) => api.put(`/users/${userId}/freeze`),
  unfreeze: (userId: any) => api.put(`/users/${userId}/unfreeze`),
  delete: (userId: any) => api.delete(`/users/${userId}`),
  updateRole: (userId: any, role: any) => api.put(`/users/${userId}/role?role=${role}`),
  forcePasswordReset: (userId: any, password: any) => api.put(`/users/${userId}/force-password`, { password }),
};

// Properties API
export const propertiesAPI = {
  getAll: (params: any) => api.get('/properties', { params }),
  getById: (propertyId: any) => api.get(`/properties/${propertyId}`),
  create: (propertyData: any) => api.post('/properties', propertyData),
  update: (propertyId: any, propertyData: any) => api.put(`/properties/${propertyId}`, propertyData),
  delete: (propertyId: any) => api.delete(`/properties/${propertyId}`),
};

// Tenants API
export const tenantsAPI = {
  getAll: (params: any) => api.get('/tenants', { params }),
  getById: (tenantId: any) => api.get(`/tenants/${tenantId}`),
  create: (tenantData: any) => api.post('/tenants', tenantData),
  update: (tenantId: any, tenantData: any) => api.put(`/tenants/${tenantId}`, tenantData),
  delete: (tenantId: any) => api.delete(`/tenants/${tenantId}`),
  getMe: () => api.get('/tenants/me'),
  sendBill: (tenantId: any) => api.post(`/tenants/${tenantId}/send-bill`),
};

// Transactions API
export const transactionsAPI = {
  getAll: (params: any) => api.get('/transactions', { params }),
  getById: (transactionId: any) => api.get(`/transactions/${transactionId}`),
  create: (transactionData: any) => api.post('/transactions', transactionData),
  getMyTransactions: () => api.get('/transactions/me'),
  payRent: (data: any) => api.post('/transactions/me', data),
  payReal: (data: any) => api.post('/tenants/me/pay', data),
  verify: (transactionId: any) => api.put(`/transactions/${transactionId}/verify`),
};

// Notifications API
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id: any) => api.put(`/notifications/${id}/read`),
};

// Verifications API
export const verificationsAPI = {
  getAll: (params: any) => api.get('/verifications', { params }),
  request: (propertyId: any) => api.post('/verifications', { property_id: propertyId }),
  approve: (verificationId: any) => api.put(`/verifications/${verificationId}/approve`),
  reject: (verificationId: any) => api.put(`/verifications/${verificationId}/reject`),
};

// Analytics API
export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getPropertyAnalytics: (propertyId: any) => api.get(`/analytics/properties/${propertyId}`),
};

// Communities API
export const communitiesAPI = {
  getAll: () => api.get('/communities'),
  getById: (communityId: any) => api.get(`/communities/${communityId}`),
  create: (communityData: any) => api.post('/communities', communityData),
  addMaintenance: (communityId: any, data: any) =>
    api.post(`/communities/${communityId}/maintenance?title=${data.title}&description=${data.description}&priority=${data.priority}`),
  submitRequest: (data: any) => api.post('/maintenance', data),
  getMyRequests: () => api.get('/maintenance/me'),
  getAllRequests: () => api.get('/maintenance'),
};

// Audit Logs API
export const auditLogsAPI = {
  getAll: (params: any) => api.get('/audit-logs', { params }),
};

// Files API
export const filesAPI = {
  upload: (file: any) => {
    const formData = new FormData();
    // Assuming file is an object with uri, type, and name (standard React Native file upload)
    formData.append('file', file);
    return api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

// Settings API
export const settingsAPI = {
  getAgency: (companyId: any) => api.get('/settings/agency', { params: { company_id: companyId } }),
  updateAgency: (data: any) => api.put('/settings/agency', data),
  getSystem: () => api.get('/settings/system'),
  updateSystem: (data: any) => api.put('/settings/system', data),
};

// Public API
export const publicAPI = {
  getProperties: (params: any = {}) => api.get('/public/properties', { params }),
  getProperty: (id: any) => api.get(`/public/properties/${id}`),
  getSubdomain: (subdomain: any) => api.get(`/public/subdomain/${subdomain}`),
  subscribe: (email: any) => api.post('/public/subscribe', { email }),
  submitInquiry: (data: any) => api.post('/public/inquiries', data),
};

export default api;
