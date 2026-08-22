import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const getBackendURL = () => {
  if (__DEV__) {
    const hostUri = Constants?.expoConfig?.hostUri;
    if (hostUri) {
      const hostIp = hostUri.split(':')[0];
      return `http://${hostIp}:8080`;
    }
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:8080';
    }
    return 'http://localhost:8080';
  }

  if (process.env.EXPO_PUBLIC_BACKEND_URL) {
    return process.env.EXPO_PUBLIC_BACKEND_URL;
  }
  
  return 'https://api.rentchain.co';
};

const API_URL = getBackendURL();

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
  timeout: 8000,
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

// Clean response interceptor to handle session expiration seamlessly
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Cleanly ignore 401 on status check without crashing app
      if (error.config?.url?.includes('/auth/me') || error.config?.url?.includes('/auth/logout')) {
        return Promise.reject({ isAuthCheck: true, ...error });
      }
    }
    return Promise.reject(error);
  }
);

export default api;
