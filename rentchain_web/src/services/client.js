import axios from 'axios';

export const getBackendURL = () => {
  let url = import.meta.env.VITE_BACKEND_URL;
  const { hostname, protocol } = window.location;
  
  if (url && (url.includes('localhost') || url.includes('127.0.0.1')) && hostname !== 'localhost' && hostname !== '127.0.0.1') {
    url = null;
  }
  
  if (url) return url;
  
  if (import.meta.env.DEV || hostname.includes('localhost') || hostname === '127.0.0.1') {
    return `${protocol}//localhost:8080`;
  }
  return `${protocol}//${hostname}`;
};

export const API_URL = getBackendURL();

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
