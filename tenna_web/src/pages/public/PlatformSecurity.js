import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { SecurityHero, IdentityCards, OperationalSafeguards, SecurityCompliance } from './platform-security/sections/SecuritySections';

export default function PlatformSecurity() {
  return (
    <div className="min-h-screen bg-background font-sans">
      <nav className="fixed top-0 w-full z-50 glass-header shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <BrandLogo />
          <Link to="/" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">Back to Home</Link>
        </div>
      </nav>
      <main className="pt-32 pb-20 px-4 max-w-5xl mx-auto">
        <SecurityHero />
        <IdentityCards />
        <OperationalSafeguards />
        <SecurityCompliance />
      </main>
    </div>
  );
}