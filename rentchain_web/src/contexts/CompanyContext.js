import React, { createContext, useContext, useState, useEffect } from 'react';
import { publicAPI } from '../services/api';

const CompanyContext = createContext(null);

export const useCompany = () => {
  const context = useContext(CompanyContext);
  if (!context) throw new Error('useCompany must be used within CompanyProvider');
  return context;
};

export const CompanyProvider = ({ children }) => {
  const [company, setCompany] = useState(null);
  const [isSubdomain, setIsSubdomain] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const detectAndFetchSubdomain = async () => {
      const hostname = window.location.hostname;
      
      // Basic hostname parsing (e.g., realstar.localhost or realstar.rentchain.com)
      const parts = hostname.split('.');
      
      // Determine if we are on a subdomain
      // If we are on localhost, parts length > 1 means subdomain (e.g. realstar.localhost)
      // If on production domain, parts length > 2 means subdomain (e.g. realstar.rentchain.com)
      // We will exclude 'www'
      const isIP = /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(hostname);
      let subdomainStr = null;
      
      if (!isIP) {
        if (hostname.includes('localhost') && parts.length > 1) {
          subdomainStr = parts[0];
        } else if (!hostname.includes('localhost') && parts.length >= 3) {
          subdomainStr = parts[0];
        }
      }

      if (subdomainStr === 'www' || !subdomainStr) {
        // Global context
        setIsSubdomain(false);
        setLoading(false);
        return;
      }

      // We have a subdomain, put app in Subdomain Mode
      setIsSubdomain(true);

      try {
        const response = await publicAPI.getSubdomain(subdomainStr);
        const companyData = response.data;
        setCompany(companyData);

        // Inject dynamic branding CSS variables
        if (companyData.branding?.primary_color) {
          document.documentElement.style.setProperty('--primary-color', companyData.branding.primary_color);
        }
      } catch (err) {
        console.error('Failed to resolve subdomain', err);
        setError('Subdomain not found or inactive');
      } finally {
        setLoading(false);
      }
    };

    detectAndFetchSubdomain();
  }, []);

  return (
    <CompanyContext.Provider value={{ company, isSubdomain, loading, error }}>
      {children}
    </CompanyContext.Provider>
  );
};
