import React from 'react';
import { ShieldCheck, Lock, Eye, CheckCircle, Fingerprint, UserFocus, Handshake, Globe } from '@phosphor-icons/react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Link } from 'react-router-dom';

const PlatformSecurity = () => {
  return (
    <div className="min-h-screen bg-background font-sans">
      <nav className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <BrandLogo />
          <Link to="/" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">
            Back to Home
          </Link>
        </div>
      </nav>

      <main className="pt-32 pb-20 px-4 max-w-5xl mx-auto">
        <div className="text-center mb-16 fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-bold mb-4">
            <ShieldCheck weight="fill" />
            Security & Trust Framework
          </div>
          <h1 className="text-4xl md:text-6xl font-heading font-black text-text-primary mb-6">
            Renting with <span className="text-primary italic">Absolute Confidence</span>.
          </h1>
          <p className="text-xl text-text-secondary max-w-2xl mx-auto leading-relaxed">
            We've built a multi-layered safety ecosystem to protect every transaction, identity, and interaction on our platform.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-20">
          <div className="p-10 rounded-[40px] bg-surface-alt border border-border hover:border-primary/50 transition-all duration-500 shadow-sm group">
            <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Fingerprint size={32} className="text-primary" weight="duotone" />
            </div>
            <h3 className="text-2xl font-heading font-bold mb-4 text-text-primary">Identity Sovereignty</h3>
            <p className="text-text-secondary leading-relaxed">
              Every user—Agent, Landlord, or Tenant—undergoes a rigorous verification process. We ensure that you are always dealing with verified individuals, significantly reducing the risk of fraud and impersonation.
            </p>
          </div>

          <div className="p-10 rounded-[40px] bg-surface-alt border border-border hover:border-success/50 transition-all duration-500 shadow-sm group">
            <div className="w-14 h-14 bg-success/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <UserFocus size={32} className="text-success" weight="duotone" />
            </div>
            <h3 className="text-2xl font-heading font-bold mb-4 text-text-primary">Zero-Trust Privacy</h3>
            <p className="text-text-secondary leading-relaxed">
              Following strict Data Protection Act standards, we ensure your personal documents and sensitive info are encrypted. Our "Zero-Knowledge" approach means even our staff can only access data required for essential verification.
            </p>
          </div>
        </div>

        <div className="rounded-[48px] bg-surface-alt p-8 md:p-16 border border-border shadow-2xl relative overflow-hidden">
          <h2 className="text-3xl font-heading font-black mb-12 text-center text-text-primary">Operational Safeguards</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {[
              { 
                title: 'Transaction Integrity', 
                icon: Globe,
                desc: 'All payments generate an immutable digital footprint, preventing disputes and ensuring a clear, unalterable financial history.' 
              },
              { 
                title: 'Escrow Protection', 
                icon: Handshake,
                desc: 'Tenant deposits are held in secure, audited accounts, ensuring fair release processes according to Kenyan rental laws.' 
              },
              { 
                title: 'Listing Verification', 
                icon: CheckCircle,
                desc: 'Before a property goes public, our team verifies land documentation and physical existence to eliminate "ghost listings".' 
              }
            ].map((item, i) => (
              <div key={i} className="flex flex-col gap-4">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center mb-2">
                   <item.icon size={24} className="text-primary" weight="fill" />
                </div>
                <h4 className="font-bold text-lg text-text-primary">{item.title}</h4>
                <p className="text-sm text-text-secondary leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-20 text-center">
            <p className="text-sm text-text-secondary mb-4 italic">RentChain is fully compliant with Kenyan Digital Regulatory Standards.</p>
            <div className="flex justify-center gap-6 opacity-40 grayscale hover:grayscale-0 transition-all">
                <ShieldCheck size={40} />
                <Lock size={40} />
            </div>
        </div>
      </main>
    </div>
  );
};

export default PlatformSecurity;
