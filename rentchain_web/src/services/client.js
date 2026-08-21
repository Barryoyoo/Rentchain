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

export default api;
