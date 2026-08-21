import React from 'react';
import { ShieldCheck, Lock, CheckCircle, Fingerprint, UserFocus, Handshake, Globe } from '@phosphor-icons/react';

export function SecurityHero() {
  return (
    <div className="text-center mb-16">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-bold mb-4">
        <ShieldCheck weight="fill" /> Security and Trust Framework
      </div>
      <h1 className="text-4xl md:text-6xl font-heading font-black text-text-primary mb-6">
        Renting with <span className="text-primary italic">Absolute Confidence</span>.
      </h1>
      <p className="text-xl text-text-secondary max-w-2xl mx-auto leading-relaxed">
        We have built a multi-layered safety ecosystem to protect every transaction, identity, and interaction on our platform.
      </p>
    </div>
  );
}

export function IdentityCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-20">
      {[
        { icon: Fingerprint, title: 'Identity Sovereignty', accent: 'primary', desc: 'Every user undergoes a rigorous verification process. You are always dealing with verified individuals, significantly reducing the risk of fraud and impersonation.' },
        { icon: UserFocus,   title: 'Zero-Trust Privacy',  accent: 'success',  desc: 'Following strict Data Protection Act standards, your personal documents and sensitive info are encrypted. Our approach means even our staff only access data required for essential verification.' },
      ].map(({ icon: Icon, title, accent, desc }, i) => (
        <div key={i} className={`p-10 rounded-[40px] glass-panel hover:border-${accent}/50 transition-all duration-500 shadow-sm group`}>
          <div className={`w-14 h-14 bg-${accent}/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
            <Icon size={32} className={`text-${accent}`} weight="duotone" />
          </div>
          <h3 className="text-2xl font-heading font-bold mb-4 text-text-primary">{title}</h3>
          <p className="text-text-secondary leading-relaxed">{desc}</p>
        </div>
      ))}
    </div>
  );
}

export function OperationalSafeguards() {
  const items = [
    { title: 'Transaction Integrity', icon: Globe,       desc: 'All payments generate an immutable digital footprint, preventing disputes and ensuring a clear, unalterable financial history.' },
    { title: 'Escrow Protection',     icon: Handshake,   desc: 'Tenant deposits are held in secure, audited accounts, ensuring fair release processes according to Kenyan rental laws.' },
    { title: 'Listing Verification',  icon: CheckCircle, desc: 'Before a property goes public, our team verifies land documentation and physical existence to eliminate ghost listings.' },
  ];
  return (
    <div className="rounded-[48px] glass-card p-8 md:p-16 shadow-2xl relative overflow-hidden">
      <h2 className="text-3xl font-heading font-black mb-12 text-center text-text-primary">Operational Safeguards</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        {items.map((item, i) => (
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
  );
}

export function SecurityCompliance() {
  return (
    <div className="mt-20 text-center">
      <p className="text-sm text-text-secondary mb-4 italic">RentChain is fully compliant with Kenyan Digital Regulatory Standards.</p>
      <div className="flex justify-center gap-6 opacity-40 grayscale hover:grayscale-0 transition-all">
        <ShieldCheck size={40} />
        <Lock size={40} />
      </div>
    </div>
  );
}