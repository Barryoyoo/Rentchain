import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCompany } from '../../contexts/CompanyContext';
import { publicAPI } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Buildings, MapPin, ArrowRight, ShieldCheck, House } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { PropertyCard } from '../../components/ui/PropertyCard';
import { PublicFooter } from '../../components/layout/PublicFooter';

const LandlordLanding = () => {
  const { company, loading: contextLoading, error } = useCompany();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (company && company.owner_id) {
      fetchCompanyProperties();
    }
  }, [company]);

  const fetchCompanyProperties = async () => {
    try {
      setLoading(true);
      // Ideally we would filter by owner_id on the API side.
      // For Phase 1, we fetch all and filter client side.
      const res = await publicAPI.getProperties();
      const companyProps = res.data.filter(p => p.owner_id === company.owner_id);
      setProperties(companyProps);
    } catch (err) {
      toast.error('Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  if (contextLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2" style={{ borderColor: company?.branding?.primary_color || 'var(--primary-color)' }}></div>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-center px-4">
        <Buildings size={64} className="text-muted-foreground opacity-20 mb-4" />
        <h1 className="text-3xl font-heading font-black text-text-primary mb-2">Company Not Found</h1>
        <p className="text-text-secondary mb-6">The portal you are looking for does not exist or is inactive.</p>
        <Button onClick={() => window.location.href = window.location.origin} className="bg-primary text-white">
          Return to RentChain Global
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen font-sans bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <BrandLogo companyName={company.name} logoUrl={company.branding?.logo_url} />
          <div className="flex items-center gap-6">
            <ThemeToggle />
            <Link to="/login">
              <Button className="rounded-xl px-6 font-bold shadow-lg text-primary-foreground bg-primary hover:opacity-90">
                Portal Login
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-40 pb-20 px-4 text-center">
        <h1 className="text-4xl md:text-6xl font-heading font-black text-text-primary mb-4">
          Welcome Home.
        </h1>
        <p className="text-xl text-text-secondary max-w-2xl mx-auto mb-8">
          Browse our premium properties or log into your portal to securely pay rent and log maintenance requests.
        </p>
      </section>

      {/* Properties List */}
      <section className="py-20 px-4 max-w-7xl mx-auto">
        <h2 className="text-3xl font-heading font-black text-text-primary mb-8 border-b border-border pb-4">Our Available Properties</h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-[400px] bg-surface animate-pulse rounded-2xl shadow-sm border border-border" />
            ))}
          </div>
        ) : properties.length === 0 ? (
          <div className="text-center py-20 bg-surface border border-border rounded-3xl shadow-sm">
            <ShieldCheck size={64} className="mx-auto text-muted-foreground opacity-20 mb-4" />
            <h3 className="text-xl font-heading font-bold text-text-primary mb-2">No Vacancies</h3>
            <p className="text-text-secondary">All properties managed by {company.name} are currently occupied.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {properties.map(property => (
              <PropertyCard key={property.property_id} property={property} />
            ))}
          </div>
        )}
      </section>

      <PublicFooter />
    </div>
  );
};

export default LandlordLanding;
