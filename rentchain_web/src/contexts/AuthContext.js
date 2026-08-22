import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const checkAuth = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/auth/me`, {
        withCredentials: true,
        timeout: 4000,
      });
      setUser(response.data);
    } catch (err) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    checkAuth();
    // Safety fallback: Force disable loading spinner after 3.5 seconds if network hangs
    const timer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 3500);
    return () => { isMounted = false; clearTimeout(timer); };
  }, [checkAuth]);

  const login = async (email, password, selected_profile = null) => {
    try {
      setError(null);
      const payload = { email, password };
      if (selected_profile) payload.selected_profile = selected_profile;

      const response = await axios.post(
        `${API_URL}/api/auth/login`,
        payload,
        { withCredentials: true }
      );

      if (response.data.requires_selection) {
        return { requires_selection: true, profiles: response.data.profiles };
      }

      if (response.data.requires_2fa) {
        return { requires_2fa: true, email, selected_profile: response.data.selected_profile };
      }

      setUser(response.data);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.detail || 'Login failed';
      setError(message);
      throw new Error(message);
    }
  };

  const loginWith2FA = async (email, password, code, selected_profile = null) => {
    try {
      setError(null);
      const payload = { email, password, code };
      if (selected_profile) payload.selected_profile = selected_profile;
      const response = await axios.post(
        `${API_URL}/api/auth/login-2fa`,
        payload,
        { withCredentials: true }
      );
      setUser(response.data);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.detail || '2FA verification failed';
      setError(message);
      throw new Error(message);
    }
  };

  const register = async (userData) => {
    try {
      setError(null);
      const response = await axios.post(
        `${API_URL}/api/auth/register`,
        userData,
        { withCredentials: true }
      );
      setUser(response.data);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.detail || 'Registration failed';
      setError(message);
      throw new Error(message);
    }
  };

  const registerLandlord = async (landlordData) => {
    try {
      setError(null);
      const response = await axios.post(
        `${API_URL}/api/auth/register-landlord`,
        landlordData,
        { withCredentials: true }
      );
      setUser(response.data);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.detail || 'Landlord registration failed';
      setError(message);
      throw new Error(message);
    }
  };

  const logout = async () => {
    try {
      await axios.post(`${API_URL}/api/auth/logout`, {}, { withCredentials: true });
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
