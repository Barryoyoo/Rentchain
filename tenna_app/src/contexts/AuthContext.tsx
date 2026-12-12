import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { setStoredAuthToken, preloadAuthToken, getInMemoryToken } from '../services/client';
import { CacheService } from '../services/cache';
import * as SecureStore from 'expo-secure-store';

const AuthContext = createContext<any>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkAuth = useCallback(async () => {
    try {
      // 1. Check if token exists in memory or SecureStore
      let token = getInMemoryToken();
      if (!token) {
        token = await preloadAuthToken();
      }

      // If no token exists, user is definitely unauthenticated — resolve in 0ms!
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      // 2. Load cached user profile instantly so UI never flashes a skeleton
      const cached = await CacheService.get<any>('cached_auth_user', 1440);
      if (cached) {
        setUser(cached);
        setLoading(false);
      }

      // 3. Silently revalidate active session with backend
      const response = await api.get('/auth/me');
      if (response.data) {
        setUser(response.data);
        await CacheService.set('cached_auth_user', response.data);
      }
    } catch (err: any) {
      if (err.response?.status === 401 || err.isAuthCheck) {
        // Token expired
        await setStoredAuthToken(null);
        await CacheService.remove('cached_auth_user');
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    checkAuth();
    // Safety fallback timeout reduced from 3000ms to 1200ms
    const timer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 1200);
    return () => { isMounted = false; clearTimeout(timer); };
  }, [checkAuth]);

  const login = async (email: any, password: any, selected_profile: any = null) => {
    try {
      setError(null);
      const payload: any = { email, password };
      if (selected_profile) payload.selected_profile = selected_profile;

      const response = await api.post('/auth/login', payload);

      if (response.data.requires_selection) {
        return { requires_selection: true, profiles: response.data.profiles };
      }

      if (response.data.requires_2fa) {
        return { requires_2fa: true, email, selected_profile: response.data.selected_profile };
      }

      setUser(response.data);
      if (response.data.token) {
        await setStoredAuthToken(response.data.token);
        await CacheService.set('cached_auth_user', response.data);
      }
      
      return { success: true, user: response.data };
    } catch (err: any) {
      const message = err.response?.data?.detail || 'Login failed';
      setError(message);
      throw new Error(message);
    }
  };

  const loginWith2FA = async (email: any, password: any, code: any, selected_profile: any = null) => {
    try {
      setError(null);
      const payload: any = { email, password, code };
      if (selected_profile) payload.selected_profile = selected_profile;
      const response = await api.post('/auth/login-2fa', payload);
      setUser(response.data);
      if (response.data.token) {
        await setStoredAuthToken(response.data.token);
        await CacheService.set('cached_auth_user', response.data);
      }
      return { success: true, user: response.data };
    } catch (err: any) {
      const message = err.response?.data?.detail || '2FA verification failed';
      setError(message);
      throw new Error(message);
    }
  };

  const register = async (userData: any) => {
    try {
      setError(null);
      const response = await api.post('/auth/register', userData);
      setUser(response.data);
      if (response.data.token) {
        await setStoredAuthToken(response.data.token);
        await CacheService.set('cached_auth_user', response.data);
      }
      return { success: true, user: response.data };
    } catch (err: any) {
      const message = err.response?.data?.detail || 'Registration failed';
      setError(message);
      throw new Error(message);
    }
  };

  const registerLandlord = async (landlordData: any) => {
    try {
      setError(null);
      const response = await api.post('/auth/register-landlord', landlordData);
      setUser(response.data);
      if (response.data.token) {
        await setStoredAuthToken(response.data.token);
        await CacheService.set('cached_auth_user', response.data);
      }
      return { success: true, user: response.data };
    } catch (err: any) {
      const message = err.response?.data?.detail || 'Landlord registration failed';
      setError(message);
      throw new Error(message);
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout', {}).catch(() => {});
    } catch (err) {
      // ignore
    } finally {
      try {
        await setStoredAuthToken(null);
        await CacheService.remove('cached_auth_user');
        await SecureStore.deleteItemAsync('tenna_subdomain').catch(() => {});
        await SecureStore.deleteItemAsync('rentchain_subdomain').catch(() => {});
      } catch (e) {}
      setUser(null);
    }
  };

  const deleteAccount = async () => {
    try {
      await api.delete('/auth/me');
    } finally {
      try {
        await setStoredAuthToken(null);
        await CacheService.remove('cached_auth_user');
        await SecureStore.deleteItemAsync('tenna_subdomain').catch(() => {});
        await SecureStore.deleteItemAsync('rentchain_subdomain').catch(() => {});
      } catch (e) {}
      setUser(null);
    }
  };

  const value = {
    user,
    loading,
    error,
    login,
    loginWith2FA,
    register,
    registerLandlord,
    logout,
    deleteAccount,
    checkAuth,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin' || user?.role === 'superadmin',
    isSuper: user?.role === 'superadmin',
    isAgent: user?.role === 'agent',
    isTenant: user?.role === 'tenant',
    isGuest: user?.role === 'guest',
    isPending: user?.status === 'pending',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
