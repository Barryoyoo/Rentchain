import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Reveal } from '../components/HomeAnimations';
import { ArrowUpRight } from '@phosphor-icons/react';

export default function CtaSection() {
  const navigate = useNavigate();
  return (
    <section className="py-32 relative overflow-hidden bg-background">
      <div className="absolute inset-0" style={{
        backgroundImage: 'linear-gradient(rgba(150,150,150,0.05) 1px,transparent 1px),linear-gradient(90deg,rgba(150,150,150,0.05) 1px,transparent 1px)',
        backgroundSize: '60px 60px',
      }} />
      <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg,transparent,hsl(var(--primary)/0.5),transparent)' }} />
      <div className="absolute top-1/2 left-1/4 w-96 h-96 rounded-full blur-3xl -translate-y-1/2 pointer-events-none bg-primary/10" />
      <div className="absolute top-1/2 right-1/4 w-80 h-80 rounded-full blur-3xl -translate-y-1/2 pointer-events-none bg-accent/5" />

      <Reveal className="relative max-w-4xl mx-auto px-6 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border mb-8 text-xs font-bold border-primary/30 bg-primary/10 text-primary">
          Join 18,000+ Kenyans Today
        </div>
        <h2 className="font-heading font-black text-text-primary mb-6 leading-tight" style={{ fontSize: 'clamp(2.2rem, 5vw, 4.5rem)' }}>
          Ready to Rent or<br />List Your Home?
        </h2>
        <p className="mb-12 max-w-2xl mx-auto text-lg leading-relaxed text-text-secondary">
          RentChain is the easiest way to find a verified house or short-term stay in Kenya. No broker fees, no scams, and 100% digital leases. Create your free account today to save your favorite listings or apply for a home.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button onClick={() => navigate('/get-started')}
            className="h-14 px-10 rounded-2xl text-base font-black bg-primary text-primary-foreground flex items-center gap-2 justify-center transition-all hover:bg-primary/90 active:scale-95 shadow-lg shadow-primary/20">
            Create Free Account <ArrowUpRight size={20} />
          </button>
          <Link to="/platform-security">
            <button className="h-14 px-10 rounded-2xl text-base font-bold text-text-primary flex items-center justify-center gap-2 transition-all border border-border hover:bg-surface-alt">
              Learn More
            </button>
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
