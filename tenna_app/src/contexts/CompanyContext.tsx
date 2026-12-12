import React, { createContext, useContext, useState, useEffect } from 'react';
import { publicAPI } from '../services/api';
import * as SecureStore from 'expo-secure-store';

const CompanyContext = createContext<any>(null);

export const useCompany = () => {
  const context = useContext(CompanyContext);
  if (!context) throw new Error('useCompany must be used within CompanyProvider');
  return context;
};

export const CompanyProvider = ({ children }: { children: React.ReactNode }) => {
  const [company, setCompany] = useState<any>(null);
  const [isSubdomain, setIsSubdomain] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // In the mobile app, we can't easily detect subdomains from URL.
  // We can load a previously saved subdomain from SecureStore instead.
  useEffect(() => {
    const loadCompany = async () => {
      try {
        const savedSubdomain = await SecureStore.getItemAsync('rentchain_subdomain');
        
        if (!savedSubdomain || savedSubdomain === 'www') {
          setIsSubdomain(false);
          setLoading(false);
          return;
        }

        setIsSubdomain(true);
        const response = await publicAPI.getSubdomain(savedSubdomain);
        const companyData = response.data;
        setCompany(companyData);

        // Note: We can't inject CSS variables directly into document.documentElement in RN.
        // We'd have to provide it via context to dynamically style components if needed.

      } catch (err) {
        console.error('Failed to resolve subdomain', err);
        setError('Subdomain not found or inactive');
      } finally {
        setLoading(false);
      }
    };

    loadCompany();
  }, []);

  const setSubdomain = async (subdomain: string) => {
    await SecureStore.setItemAsync('rentchain_subdomain', subdomain);
    setIsSubdomain(true);
    // Reload company data...
    try {
      const response = await publicAPI.getSubdomain(subdomain);
      setCompany(response.data);
    } catch(err) {
      console.error(err);
    }
  };

  return (
    <CompanyContext.Provider value={{ company, isSubdomain, loading, error, setSubdomain }}>
      {children}
    </CompanyContext.Provider>
  );
};
