import axios from 'axios';

/**
 * Dynamically resolves backend API URL based on whatever Wi-Fi or host network is active.
 * Works seamlessly across localhost, mobile Wi-Fi IPs (192.168.x.x, 10.x.x.x, 172.x.x.x), and production domains.
 */
export const getBackendURL = () => {
  const envUrl = import.meta.env.VITE_BACKEND_URL;
  // If a production or explicit cloud URL is provided (not localhost), honor it
  if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
    return envUrl;
  }

  const { hostname, protocol, port } = window.location;

  // 1. Localhost on dev machine
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `${protocol}//localhost:8080`;
  }

  // 2. Connected via Wi-Fi IP or Local Network
  const isIPv4 = /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(hostname);
  if (isIPv4 || port === '5173' || port === '3000' || import.meta.env.DEV) {
    // If hostname includes agency subdomain prefix (e.g. agency.192.168.1.8)
    const parts = hostname.split('.');
    let targetHost = hostname;
    if (parts.length > 4) {
      targetHost = parts.slice(-4).join('.');
    }
    return `${protocol}//${targetHost}:8080`;
  }

  // 3. Production domain fallback
  return `${protocol}//${hostname}`;
};

export const API_URL = getBackendURL();

export const api = axios.create({
  baseURL: `${getBackendURL()}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Dynamic request interceptor to always follow the current active Wi-Fi / LAN IP
api.interceptors.request.use((config) => {
  config.baseURL = `${getBackendURL()}/api`;
  return config;
});

export default api;
