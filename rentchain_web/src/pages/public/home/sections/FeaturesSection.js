import React from 'react';
import { Reveal, RevealLine } from '../components/HomeAnimations';
import { ShieldCheck, CurrencyDollar, SealCheck, Receipt, ArrowRight } from '@phosphor-icons/react';

const FEATURES = [
  { icon: ShieldCheck, title: 'Title Deed Verified', desc: 'Every listing cross-referenced with official Kenya land registry before going live.', accent: '#1E3A2F' },
  { icon: CurrencyDollar, title: 'M-Pesa Payments', desc: 'Pay rent directly via M-Pesa STK push. No middlemen, instant receipts on your phone.', accent: '#3b82f6' },
  { icon: SealCheck, title: 'Digital Leases', desc: 'Legally binding agreements generated and signed online. No printing, no queues.', accent: '#8b5cf6' },
  { icon: Receipt, title: 'Smart Billing', desc: 'Automated SMS reminders 2 days before rent due — never miss a payment deadline.', accent: '#f59e0b' },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="py-28 relative overflow-hidden" style={{ background: 'hsl(var(--background))' }}>
      <div className="absolute pointer-events-none inset-0" style={{
        background: 'radial-gradient(ellipse at 80% 20%, rgba(139,92,246,0.05) 0%, transparent 50%), radial-gradient(ellipse at 20% 80%, rgba(30,58,47,0.05) 0%, transparent 50%)',
      }} />
      <div className="max-w-7xl mx-auto px-6 relative">
        <Reveal className="mb-4"><RevealLine /></Reveal>
        <Reveal delay={100} className="mb-4">
          <p className="text-sm font-bold uppercase tracking-widest mt-4" style={{ color: '#1E3A2F' }}>Why RentChain</p>
        </Reveal>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-16 gap-8">
          <Reveal delay={150} className="max-w-xl">
            <h2 className="text-4xl md:text-5xl font-heading font-black" style={{ color: 'hsl(var(--text-primary))' }}>
              Everything You Need,<br />One Platform
            </h2>
          </Reveal>
          <Reveal delay={250}>
            <p className="text-lg max-w-sm" style={{ color: 'hsl(var(--text-secondary))' }}>
              No middlemen, no hidden fees, no paperwork. Just seamless property management.
            </p>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((f, i) => (
            <Reveal key={i} delay={i * 120} y={50}>
              <div className="group relative p-8 rounded-3xl cursor-default h-full overflow-hidden transition-all duration-500 hover:-translate-y-2 glass-panel"
                style={{ background: `${f.accent}08`, borderColor: `${f.accent}20` }}>
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                  style={{ background: `radial-gradient(ellipse at 20% 20%, ${f.accent}18, transparent 60%)` }} />
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-all duration-300 group-hover:scale-110"
                  style={{ background: `${f.accent}15`, border: `1px solid ${f.accent}25` }}>
                  <f.icon size={26} weight="duotone" style={{ color: f.accent }} />
                </div>
                <h3 className="text-base font-heading font-black mb-3" style={{ color: 'hsl(var(--text-primary))' }}>{f.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: 'hsl(var(--text-secondary))' }}>{f.desc}</p>
                <div className="flex items-center gap-1 text-xs font-bold mt-5 transition-all duration-300 opacity-0 group-hover:opacity-100" style={{ color: f.accent }}>
                  Learn more <ArrowRight size={11} />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
