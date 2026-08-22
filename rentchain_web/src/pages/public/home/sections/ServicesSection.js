import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, CurrencyCircleDollar, Buildings, Handshake } from '@phosphor-icons/react';
import { Reveal, RevealLine } from '../components/HomeAnimations';

export default function ServicesSection() {
  const services = [
    {
      icon: ShieldCheck,
      title: 'Verified Listings Only',
      desc: 'Every landlord and property on our platform undergoes a strict verification process. Say goodbye to real estate scams and fake listings.'
    },
    {
      icon: CurrencyCircleDollar,
      title: 'Zero Broker Fees',
      desc: 'We connect you directly with property owners and managers. There are absolutely no hidden broker fees or viewing charges.'
    },
    {
      icon: Buildings,
      title: 'Digital Lease Agreements',
      desc: 'Review, sign, and manage your tenancy agreements completely online. A secure, paperless way to secure your new home.'
    },
    {
      icon: Handshake,
      title: 'Automated Rent Payments',
      desc: 'Pay rent instantly using M-Pesa or card. Get automated digital receipts and track your payment history seamlessly.'
    }
  ];

  return (
    <section className="py-24 bg-background relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <Reveal y={20}>
            <RevealLine />
            <span className="text-primary font-bold text-sm tracking-widest uppercase mb-2 mt-4 block">What We Offer</span>
            <h2 className="text-3xl md:text-5xl font-heading font-black text-text-primary mb-6">
              More Than Just a <br /> Listing Site
            </h2>
            <p className="text-text-secondary text-lg">
              RentChain is a complete ecosystem designed to make renting and leasing properties in Kenya safe, transparent, and completely digital.
            </p>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {services.map((service, i) => (
            <Reveal key={i} delay={i * 100} y={30}>
              <div className="flex gap-6 p-8 rounded-3xl bg-surface-alt border border-border/50 hover:border-primary/30 transition-colors h-full">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                  <service.icon size={32} weight="duotone" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-text-primary mb-3 font-heading">{service.title}</h3>
                  <p className="text-text-secondary leading-relaxed">{service.desc}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
