import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { api } from '../services/api';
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
      const response = await api.get('/auth/me');
      setUser(response.data);
    } catch (err) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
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
      // Since backend might use cookies, Axios will handle them automatically if properly configured.
      // Alternatively, if there's a token returned, we'd save it here.
      if (response.data.token) {
        await SecureStore.setItemAsync('rentchain_token', response.data.token);
      }
      
      return { success: true };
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
        await SecureStore.setItemAsync('rentchain_token', response.data.token);
      }
      return { success: true };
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
        await SecureStore.setItemAsync('rentchain_token', response.data.token);
      }
      return { success: true };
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
        await SecureStore.setItemAsync('rentchain_token', response.data.token);
      }
      return { success: true };
    } catch (err: any) {
      const message = err.response?.data?.detail || 'Landlord registration failed';
      setError(message);
      throw new Error(message);
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout', {});
      await SecureStore.deleteItemAsync('rentchain_token');
      await SecureStore.deleteItemAsync('rentchain_subdomain');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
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
