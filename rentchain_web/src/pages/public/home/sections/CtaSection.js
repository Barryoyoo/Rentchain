import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Reveal } from '../components/HomeAnimations';
import { ArrowUpRight } from '@phosphor-icons/react';

export default function CtaSection() {
  const navigate = useNavigate();
  return (
    <section className="py-32 relative overflow-hidden" style={{ background: 'linear-gradient(135deg,hsl(164,50%,9%),hsl(164,40%,15%))' }}>
      <div className="absolute inset-0" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.025) 1px,transparent 1px)',
        backgroundSize: '60px 60px',
      }} />
      <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg,transparent,rgba(30,58,47,0.5),transparent)' }} />
      <div className="absolute top-1/2 left-1/4 w-96 h-96 rounded-full blur-3xl -translate-y-1/2 pointer-events-none" style={{ background: 'rgba(30,58,47,0.12)' }} />
      <div className="absolute top-1/2 right-1/4 w-80 h-80 rounded-full blur-3xl -translate-y-1/2 pointer-events-none" style={{ background: 'rgba(59,130,246,0.08)' }} />

      <Reveal className="relative max-w-4xl mx-auto px-6 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border mb-8 text-xs font-bold"
          style={{ background: 'rgba(30,58,47,0.15)', borderColor: 'rgba(30,58,47,0.3)', color: '#A8C5B5' }}>
          Join 18,000+ Kenyans Today
        </div>
        <h2 className="font-heading font-black text-white mb-6 leading-tight" style={{ fontSize: 'clamp(2.2rem, 5vw, 4.5rem)' }}>
          Your Dream Home<br />Starts Here
        </h2>
        <p className="mb-12 max-w-lg mx-auto text-lg" style={{ color: 'rgba(255,255,255,0.5)' }}>
          Free to sign up. Always transparent. Real homes, real landlords.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button onClick={() => navigate('/get-started')}
            className="h-14 px-10 rounded-2xl text-base font-black text-white flex items-center gap-2 justify-center transition-all hover:opacity-90 active:scale-95"
            style={{ background: 'linear-gradient(135deg,#1E3A2F,#2D5B45)', boxShadow: '0 8px 32px rgba(30,58,47,0.45)' }}>
            Get Started Free <ArrowUpRight size={20} />
          </button>
          <Link to="/login">
            <button className="h-14 px-10 rounded-2xl text-base font-bold text-white flex items-center gap-2 transition-all"
              style={{ border: '2px solid rgba(255,255,255,0.15)' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              Sign In
            </button>
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
