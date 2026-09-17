import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useCompany } from '../../contexts/CompanyContext';
import { publicAPI } from '../../services/api';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { toast } from 'sonner';
import { LandlordNav, LandlordHero, LandlordPropertyGrid, LandlordNotFound } from './landlord-landing/components/LandlordComponents';

export default function LandlordLanding() {
  const { companyName, slug } = useParams();
  const targetIdentifier = companyName || slug;
  const { company, fetchCompany, loading: contextLoading, error } = useCompany();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (targetIdentifier) {
      fetchCompany(targetIdentifier);
    }
  }, [targetIdentifier, fetchCompany]);

  useEffect(() => {
    if (company?.owner_id) {
      (async () => {
        try {
          setLoading(true);
          const res = await publicAPI.getProperties();
          setProperties(res.data.filter(p => p.owner_id === company.owner_id));
        } catch { 
          toast.error('Failed to load listings'); 
        } finally { 
          setLoading(false); 
        }
      })();
    }
  }, [company]);

  if (contextLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }
  
  if (error || !company) return <LandlordNotFound />;

  return (
    <div className="min-h-screen font-sans bg-background">
      <LandlordNav company={company} />
      <LandlordHero />
      <section className="py-20 px-4 max-w-7xl mx-auto">
        <h2 className="text-3xl font-heading font-black text-text-primary mb-8 border-b border-border pb-4">Our Available Properties</h2>
        <LandlordPropertyGrid properties={properties} loading={loading} company={company} />
      </section>
      <PublicFooter />
    </div>
  );
}