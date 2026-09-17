import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Reveal, RevealLine } from '../components/HomeAnimations';
import {
  ShieldCheck,
  CurrencyCircleDollar,
  SealCheck,
  Receipt,
  Wrench,
  FileText,
  HouseLine,
  Handshake,
  ArrowRight
} from '@phosphor-icons/react';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Title Deed Verified',
    desc: 'Every listing is cross-referenced with official land registries before going live.',
    link: '/platform-security',
    cta: 'Security Specs'
  },
  {
    icon: CurrencyCircleDollar,
    title: 'M-Pesa STK Push',
    desc: 'Pay rent or booking deposits directly via instant M-Pesa mobile push. Zero middleman fees.',
    link: '/properties',
    cta: 'Browse Properties'
  },
  {
    icon: SealCheck,
    title: 'Digital Leases',
    desc: 'Legally binding lease contracts generated and e-signed online in minutes.',
    link: '/platform-privacy',
    cta: 'Legal & Privacy'
  },
  {
    icon: Receipt,
    title: 'Smart Billing & SMS',
    desc: 'Automated rent reminders sent via SMS before due dates — avoid late fees effortlessly.',
    link: '/get-started',
    cta: 'Manager Portal'
  },
  {
    icon: Wrench,
    title: 'Maintenance Tracking',
    desc: 'Log maintenance tickets with photos and track repairs in real-time with property managers.',
    link: '/help-center',
    cta: 'Help Center'
  },
  {
    icon: Handshake,
    title: 'Tenant Protection',
    desc: 'Transparent deposit holding and dispute resolution aligned with Kenya Rent Laws.',
    link: '/platform-security',
    cta: 'Protection Guarantee'
  },
  {
    icon: FileText,
    title: 'Automated Receipts',
    desc: 'Download instant PDF payment receipts with ownership watermarks for accounting anytime.',
    link: '/properties',
    cta: 'Payment Portal'
  },
  {
    icon: HouseLine,
    title: 'Serviced BnB Stays',
    desc: 'Book verified short-term stays, vacation homes, and serviced apartments instantly.',
    link: '/properties?type=bnb',
    cta: 'Explore BnBs'
  }
];

export default function FeaturesSection() {
  const navigate = useNavigate();

  const handleCardClick = (link) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    navigate(link);
  };

  return (
    <section id="features" className="py-28 relative overflow-hidden bg-background">
      <div className="max-w-7xl mx-auto px-6 relative">
        <Reveal className="mb-4"><RevealLine /></Reveal>
        <Reveal delay={100} className="mb-4">
          <p className="text-sm font-bold uppercase tracking-widest mt-4 text-primary">Why RentChain</p>
        </Reveal>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-16 gap-8">
          <Reveal delay={150} className="max-w-xl">
            <h2 className="text-4xl md:text-5xl font-heading font-black text-text-primary">
              Everything You Need,<br />One Seamless Platform
            </h2>
          </Reveal>
          <Reveal delay={250}>
            <p className="text-lg max-w-sm text-text-secondary">
              No brokers, no hidden fees, no tedious paperwork. Just modern real estate made simple.
            </p>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((f, i) => (
            <Reveal key={i} delay={i * 80} y={40}>
              <div
                onClick={() => handleCardClick(f.link)}
                className="group relative p-8 rounded-3xl cursor-pointer h-full flex flex-col justify-between transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl bg-surface-alt/40 border border-border/60 hover:border-primary/50"
              >
                {/* Content */}
                <div>
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-transform duration-300 group-hover:scale-110 bg-primary/10 border border-primary/20 text-primary">
                    <f.icon size={28} weight="duotone" />
                  </div>

                  <h3 className="text-lg font-heading font-black mb-3 text-text-primary group-hover:text-primary transition-colors">{f.title}</h3>
                  <p className="text-sm leading-relaxed text-text-secondary font-medium">{f.desc}</p>
                </div>

                {/* Direct CTA action */}
                <div
                  className="flex items-center gap-2 text-xs font-black uppercase tracking-wider mt-6 text-primary hover:text-primary-hover transition-all group-hover:translate-x-1"
                >
                  <span>{f.cta}</span>
                  <ArrowRight size={14} />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
