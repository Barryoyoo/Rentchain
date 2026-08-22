import React from 'react';
import { motion } from 'framer-motion';
import { MagnifyingGlass, CheckCircle, House, Wallet } from '@phosphor-icons/react';
import { Reveal } from '../components/HomeAnimations';

export default function HowItWorksSection() {
  const steps = [
    {
      icon: MagnifyingGlass,
      title: 'Find Your Property',
      desc: 'Browse our curated, verified listings across Kenya and filter by your exact needs and budget.'
    },
    {
      icon: House,
      title: 'Schedule or Book',
      desc: 'Request a viewing for a long-term rental or instantly book a short-term BnB stay online.'
    },
    {
      icon: CheckCircle,
      title: 'Sign & Verify',
      desc: 'Complete your digital lease agreement or booking confirmation without any hidden paperwork.'
    },
    {
      icon: Wallet,
      title: 'Pay & Move In',
      desc: 'Pay your rent or deposit securely via M-Pesa directly through the RentChain platform.'
    }
  ];

  return (
    <section id="how-it-works" className="py-24 bg-background relative overflow-hidden">
      <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle at 10% 50%, hsl(var(--primary)) 0%, transparent 40%)' }} />
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <Reveal y={20}>
            <span className="text-primary font-bold text-sm tracking-widest uppercase mb-2 block">How It Works</span>
            <h2 className="text-3xl md:text-5xl font-heading font-black text-text-primary mb-6">
              Your Journey to a <br /> New Home
            </h2>
            <p className="text-text-secondary text-lg">
              We've simplified the process of renting and booking stays. No more brokers, no more hidden fees. Just transparent real estate.
            </p>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, i) => (
            <Reveal key={i} delay={i * 150} y={30} className="relative group">
              <div className="glass-card p-8 rounded-3xl h-full border border-border/50 hover:border-primary/30 transition-all duration-300">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                  <step.icon size={28} weight="duotone" />
                </div>
                <h3 className="text-xl font-bold text-text-primary mb-3 font-heading">{step.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{step.desc}</p>
              </div>
              
              {/* Connector line for desktop */}
              {i < steps.length - 1 && (
                <div className="hidden lg:block absolute top-1/2 -right-4 w-8 h-px bg-border -translate-y-1/2 z-0" />
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
