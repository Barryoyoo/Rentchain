import React from 'react';
import { Reveal } from '../components/HomeAnimations';

export default function StorySection() {
  return (
    <section className="py-24 bg-surface-alt relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1577223625816-7546f13df25d?q=80&w=1920&auto=format&fit=crop')] bg-cover bg-center opacity-5 grayscale" />
      <div className="absolute inset-0 bg-background/90" />
      
      <div className="max-w-5xl mx-auto px-6 relative z-10">
        <Reveal y={20}>
          <div className="flex flex-col items-center text-center">
            <span className="text-primary font-bold text-sm tracking-widest uppercase mb-4 block border border-primary/30 bg-primary/10 px-4 py-1.5 rounded-full">Our Story</span>
            <h2 className="text-3xl md:text-5xl font-heading font-black text-text-primary mb-8">
              Why We Built RentChain
            </h2>
            
            <div className="space-y-6 text-lg text-text-secondary leading-relaxed max-w-3xl">
              <p>
                RentChain was born out of frustration. Like many Kenyans, we experienced firsthand the chaotic, stressful, and often deceitful process of finding a place to live. From ghost listings and unreturned deposits to exorbitant broker viewing fees—the real estate market was broken.
              </p>
              <p>
                We realized that both tenants and honest landlords were suffering. Tenants were getting scammed, and good landlords were struggling to find reliable tenants and manage their properties efficiently.
              </p>
              <p className="font-bold text-text-primary text-xl mt-8">
                So, we decided to change the game.
              </p>
              <p>
                We built a platform that eliminates the middleman, digitizes lease agreements, and integrates seamlessly with M-Pesa. Today, RentChain stands as Kenya's most trusted real estate ecosystem—bringing transparency, security, and peace of mind to thousands of homes.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
