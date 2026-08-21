import React from 'react';
import { Reveal, AnimatedNumber } from '../components/HomeAnimations';

export default function StatsSection() {
  return (
    <section style={{ background: 'linear-gradient(135deg,hsl(164,50%,11%),hsl(164,40%,17%))' }} className="py-20 relative overflow-hidden">
      <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(30,58,47,0.18) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(255,255,255,0.02) 0%, transparent 50%)' }} />
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center relative">
        {[
          { end: 2400, suffix: '+', label: 'Properties Listed' },
          { end: 18000, suffix: '+', label: 'Happy Tenants' },
          { end: 99, suffix: '.8%', label: 'Verified Listings' },
          { end: 0, prefix: 'KES ', label: 'Hidden Fees' },
        ].map((s, i) => (
          <Reveal key={i} delay={i * 100} y={20}>
            <p className="text-4xl md:text-5xl font-heading font-black text-white mb-2">
              <AnimatedNumber end={s.end} suffix={s.suffix || ''} prefix={s.prefix || ''} />
            </p>
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.45)' }}>{s.label}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
