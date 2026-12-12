import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Dynamically auto-detects the host IP from whichever network interface
 * the Expo packager or device is connected to (Wi-Fi, hotspot, LAN).
 */
export const getAutoDetectedHost = (): string | null => {
  try {
    // 1. Constants.expoConfig?.hostUri (Standard Expo SDK 49-57)
    const hostUri = Constants?.expoConfig?.hostUri;
    if (hostUri) {
      const host = hostUri.split(':')[0];
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        return host;
      }
    }

    // 2. manifest2 in Expo Go / modern development client
    const manifest2 = (Constants as any)?.manifest2;
    const debuggerHost2 = manifest2?.extra?.expoGo?.debuggerHost;
    if (debuggerHost2) {
      const host = debuggerHost2.split(':')[0];
      if (host) return host;
    }

    // 3. expoGoConfig in SDK 50-57
    const expoGoConfig = (Constants as any)?.expoGoConfig;
    if (expoGoConfig?.debuggerHost) {
      const host = expoGoConfig.debuggerHost.split(':')[0];
      if (host) return host;
    }

    // 4. legacy manifest debuggerHost
    const manifest = (Constants as any)?.manifest;
    if (manifest?.debuggerHost) {
      const host = manifest.debuggerHost.split(':')[0];
      if (host) return host;
    }

    // 5. Constants.linkingUri (e.g. exp://192.168.1.8:8081 or http://192.168.1.8:8081)
    const linkingUri = Constants?.linkingUri;
    if (linkingUri) {
      const match = linkingUri.match(/:\/\/(.*?)(:\d+|\/|$)/);
      if (match && match[1] && match[1] !== 'localhost' && match[1] !== '127.0.0.1') {
        return match[1];
      }
    }
  } catch {}
  return null;
};

let cachedCustomHost: string | null = null;
let inMemoryToken: string | null = null;
let inMemorySubdomain: string | null = null;
let tokenLoaded = false;
let resolvedBaseURL: string | null = null;

// Immediate background initialization of credentials
export const preloadAuthToken = async (): Promise<string | null> => {
  try {
    const t = (await SecureStore.getItemAsync('tenna_token')) || (await SecureStore.getItemAsync('rentchain_token'));
    inMemoryToken = t;
    const s = (await SecureStore.getItemAsync('tenna_subdomain')) || (await SecureStore.getItemAsync('rentchain_subdomain'));
    inMemorySubdomain = s;
    const host = await SecureStore.getItemAsync('tenna_custom_server_host').catch(() => null);
    if (host) cachedCustomHost = host;
    tokenLoaded = true;
    return t;
  } catch {
    tokenLoaded = true;
    return null;
  }
};

preloadAuthToken();

export const getInMemoryToken = () => inMemoryToken;
export const isTokenPreloaded = () => tokenLoaded;

export const setStoredAuthToken = async (token: string | null) => {
  inMemoryToken = token;
  if (token) {
    await Promise.all([
      SecureStore.setItemAsync('tenna_token', token).catch(() => {}),
      SecureStore.setItemAsync('rentchain_token', token).catch(() => {})
    ]);
  } else {
    await Promise.all([
      SecureStore.deleteItemAsync('tenna_token').catch(() => {}),
      SecureStore.deleteItemAsync('rentchain_token').catch(() => {})
    ]);
  }
};

export const setStoredSubdomain = async (subdomain: string | null) => {
  inMemorySubdomain = subdomain;
  if (subdomain) {
    await SecureStore.setItemAsync('tenna_subdomain', subdomain).catch(() => {});
  } else {
    await SecureStore.deleteItemAsync('tenna_subdomain').catch(() => {});
  }
};

/**
 * Configure or override the backend server host at runtime
 */
export const setCustomServerHost = async (host: string | null) => {
  cachedCustomHost = host;
  resolvedBaseURL = null;
  if (host) {
    await SecureStore.setItemAsync('tenna_custom_server_host', host).catch(() => {});
  } else {
    await SecureStore.deleteItemAsync('tenna_custom_server_host').catch(() => {});
  }
};

/**
 * Resolves active backend URL according to connected Wi-Fi / network
 */
export const getBackendURL = (): string => {
  if (resolvedBaseURL) return resolvedBaseURL;

  // 1. User / developer manual runtime override
  if (cachedCustomHost) {
    resolvedBaseURL = cachedCustomHost.startsWith('http') ? cachedCustomHost : `http://${cachedCustomHost}:8080`;
    return resolvedBaseURL;
  }

  // 2. In __DEV__, dynamically match the active Expo packager IP (e.g. 192.168.8.29)
  const autoHost = getAutoDetectedHost();
  if (__DEV__ && autoHost) {
    resolvedBaseURL = `http://${autoHost}:8080`;
    return resolvedBaseURL;
  }

  // 3. Explicit environment variable override
  if (process.env.EXPO_PUBLIC_BACKEND_URL) {
    resolvedBaseURL = process.env.EXPO_PUBLIC_BACKEND_URL;
    return resolvedBaseURL;
  }

  if (autoHost) {
    resolvedBaseURL = `http://${autoHost}:8080`;
    return resolvedBaseURL;
  }

  // 4. Development emulators
  if (__DEV__) {
    if (Platform.OS === 'android') {
      resolvedBaseURL = 'http://10.0.2.2:8080';
      return resolvedBaseURL;
    }
    resolvedBaseURL = 'http://localhost:8080';
    return resolvedBaseURL;
  }

  // 5. Production fallback
  resolvedBaseURL = 'https://api.tenna.co.ke';
  return resolvedBaseURL;
};

export const API_URL = getBackendURL();

export const resolveImageUrl = (url?: string | null): string => {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('file://') || url.startsWith('data:')) {
    return url;
  }
  const currentBase = getBackendURL();
  return `${currentBase}${url.startsWith('/') ? '' : '/'}${url}`;
};

export const api = axios.create({
  baseURL: `${getBackendURL()}/api`,
  withCredentials: true,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Ultra-fast zero-latency Synchronous Interceptor
api.interceptors.request.use((config) => {
  try {
    const currentBase = getBackendURL();
    config.baseURL = `${currentBase}/api`;

    if (inMemorySubdomain && inMemorySubdomain !== 'www') {
      config.headers['x-subdomain'] = inMemorySubdomain;
    }
    
    if (inMemoryToken) {
      config.headers['Authorization'] = `Bearer ${inMemoryToken}`;
    }
  } catch (error) {
    console.warn('Error in request interceptor', error);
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
