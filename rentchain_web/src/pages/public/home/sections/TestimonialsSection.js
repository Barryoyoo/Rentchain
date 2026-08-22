import React from 'react';
import { Reveal, RevealLine } from '../components/HomeAnimations';
import { Star, CheckCircle } from '@phosphor-icons/react';

const TESTIMONIALS = [
  { name: 'Amina Waweru', role: 'Tenant · Kilimani', text: 'Moving into my apartment was completely stress-free. Digital lease, SMS reminders before due date. Absolutely brilliant.', av: 'AW', c: '#10B981' },
  { name: 'David Otieno', role: 'Landlord · Westlands', text: 'Managing 3 properties used to be a nightmare. Now I get M-Pesa rent, automated receipts, and instant tenant scores.', av: 'DO', c: '#3b82f6' },
  { name: 'Sarah Njoki', role: 'Tenant · Lavington', text: 'Found my apartment in under a week. Verified title deed, clear charges, zero hidden costs. Nothing beats this.', av: 'SN', c: '#8b5cf6' },
];

export default function TestimonialsSection() {
  return (
    <section id="reviews" className="py-28 relative overflow-hidden" style={{ background: 'hsl(var(--surface-alt))' }}>
      <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg,transparent,rgba(30,58,47,0.3),transparent)' }} />
      <div className="max-w-7xl mx-auto px-6 relative">
        <Reveal><RevealLine /></Reveal>
        <Reveal delay={100}><p className="text-sm font-bold uppercase tracking-widest mt-4 mb-4" style={{ color: '#10B981' }}>Real Stories</p></Reveal>
        <Reveal delay={150} className="mb-16">
          <h2 className="text-4xl md:text-5xl font-heading font-black" style={{ color: 'hsl(var(--text-primary))' }}>Trusted Across Kenya</h2>
        </Reveal>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={i} delay={i * 130} y={40}>
              <div className="group relative p-8 rounded-3xl cursor-default overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl glass-panel">
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                  style={{ background: `radial-gradient(ellipse at 0 0, ${t.c}08, transparent 60%)` }} />
                <div className="text-5xl font-black leading-none mb-3 opacity-10 select-none" style={{ color: t.c }}>"</div>
                <div className="flex gap-1 mb-4">{[...Array(5)].map((_, j) => <Star key={j} size={13} weight="fill" style={{ color: '#f59e0b' }} />)}</div>
                <p className="text-sm leading-relaxed mb-6 italic" style={{ color: 'hsl(var(--text-secondary))' }}>"{t.text}"</p>
                <div className="flex items-center gap-3 pt-5 border-t" style={{ borderColor: 'hsl(var(--border))' }}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-black text-xs flex-shrink-0"
                    style={{ background: `linear-gradient(135deg,${t.c},${t.c}cc)` }}>{t.av}</div>
                  <div>
                    <p className="font-bold text-sm" style={{ color: 'hsl(var(--text-primary))' }}>{t.name}</p>
                    <p className="text-xs" style={{ color: 'hsl(var(--text-secondary))' }}>{t.role}</p>
                  </div>
                  <CheckCircle size={16} weight="fill" style={{ color: t.c, marginLeft: 'auto' }} />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
