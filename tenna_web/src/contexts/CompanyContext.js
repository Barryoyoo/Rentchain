import React, { createContext, useContext, useState, useCallback } from 'react';
import { publicAPI } from '../services/api';

const CompanyContext = createContext(null);

export const useCompany = () => {
  const context = useContext(CompanyContext);
  if (!context) throw new Error('useCompany must be used within CompanyProvider');
  return context;
};

export const CompanyProvider = ({ children }) => {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchCompany = useCallback(async (nameOrSlug) => {
    if (!nameOrSlug) {
      setCompany(null);
      setError(null);
      return null;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await publicAPI.getSubdomain(nameOrSlug);
      const companyData = response.data;
      setCompany(companyData);

      // Inject dynamic branding CSS variables if provided
      if (companyData.branding?.primary_color) {
        document.documentElement.style.setProperty('--primary-color', companyData.branding.primary_color);
      }
      return companyData;
    } catch (err) {
      console.error('Failed to resolve company:', err);
      setError('Company not found or inactive');
      setCompany(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearCompany = useCallback(() => {
    setCompany(null);
    setError(null);
  }, []);

  return (
    <CompanyContext.Provider value={{ company, setCompany, fetchCompany, clearCompany, isSubdomain: false, loading, error }}>
      {children}
    </CompanyContext.Provider>
  );
};
