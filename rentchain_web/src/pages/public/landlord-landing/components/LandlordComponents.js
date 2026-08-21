import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../components/ui/button';
import { BrandLogo } from '../../../../components/ui/BrandLogo';
import { ThemeToggle } from '../../../../components/ui/ThemeToggle';
import { PropertyCard } from '../../../../components/ui/PropertyCard';
import { Buildings, ShieldCheck } from '@phosphor-icons/react';

export function LandlordNav({ company }) {
  return (
    <nav className="fixed top-0 w-full z-50 glass-header shadow-sm">
      <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
        <BrandLogo companyName={company?.name} logoUrl={company?.branding?.logo_url} />
        <div className="flex items-center gap-6">
          <ThemeToggle />
          <Link to="/login">
            <Button className="rounded-xl px-6 font-bold shadow-lg text-primary-foreground bg-primary hover:opacity-90">Portal Login</Button>
          </Link>
        </div>
      </div>
    </nav>
  );
}

export function LandlordHero() {
  return (
    <section className="pt-40 pb-20 px-4 text-center">
      <h1 className="text-4xl md:text-6xl font-heading font-black text-text-primary mb-4">Welcome Home.</h1>
      <p className="text-xl text-text-secondary max-w-2xl mx-auto mb-8">
        Browse our premium properties or log into your portal to securely pay rent and log maintenance requests.
      </p>
    </section>
  );
}

export function LandlordPropertyGrid({ properties, loading, company }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {[1, 2, 3].map(i => <div key={i} className="h-[400px] bg-surface animate-pulse rounded-2xl shadow-sm border border-border" />)}
      </div>
    );
  }
  if (properties.length === 0) {
    return (
      <div className="text-center py-20 glass-panel rounded-3xl shadow-sm">
        <ShieldCheck size={64} className="mx-auto text-muted-foreground opacity-20 mb-4" />
        <h3 className="text-xl font-heading font-bold text-text-primary mb-2">No Vacancies</h3>
        <p className="text-text-secondary">All properties managed by {company?.name} are currently occupied.</p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {properties.map(property => <PropertyCard key={property.property_id} property={property} />)}
    </div>
  );
}

export function LandlordNotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-center px-4">
      <Buildings size={64} className="text-muted-foreground opacity-20 mb-4" />
      <h1 className="text-3xl font-heading font-black text-text-primary mb-2">Company Not Found</h1>
      <p className="text-text-secondary mb-6">The portal you are looking for does not exist or is inactive.</p>
      <Button onClick={() => window.location.href = window.location.origin} className="bg-primary text-white">
        Return to RentChain
      </Button>
    </div>
  );
}