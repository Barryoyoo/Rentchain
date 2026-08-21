import React from 'react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { StoriesGrid, StoriesCta } from './success-stories/components/StoriesComponents';

export default function SuccessStories() {
  return (
    <div className="min-h-screen bg-background font-sans">
      <nav className="fixed top-0 w-full z-50 glass-header shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <BrandLogo />
        </div>
      </nav>
      <main className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h1 className="text-4xl md:text-6xl font-heading font-black text-text-primary mb-6">
              Empowering Over <span className="text-primary tracking-tighter">10,000+</span> Kenyan Homes.
            </h1>
            <p className="text-xl text-text-secondary max-w-2xl mx-auto">
              Real stories from real landlords and tenants who transformed their rental experience with RentChain.
            </p>
          </div>
          <StoriesGrid />
          <StoriesCta />
        </div>
      </main>
    </div>
  );
}