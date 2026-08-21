import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { ShieldCheck, ArrowLeft } from '@phosphor-icons/react';
import { PrivacyHero, PrivacyContent } from './platform-privacy/sections/PrivacySections';

export default function PlatformPrivacy() {
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <div className="min-h-screen bg-background font-sans">
      <nav className="sticky top-0 z-50 glass-header px-4 py-4 flex items-center gap-4">
        <Link to="/" className="flex items-center gap-2 text-text-secondary hover:text-primary transition-colors text-sm font-bold">
          <ArrowLeft size={18} /> Back to Home
        </Link>
        <span className="flex-1 text-center font-heading font-black text-text-primary text-lg">RentChain Kenya</span>
        <ShieldCheck size={22} className="text-primary" weight="duotone" />
      </nav>
      <PrivacyHero />
      <PrivacyContent />
      <PublicFooter />
    </div>
  );
}