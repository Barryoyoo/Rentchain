import React from 'react';
import { Question, ChatTeardropText, BookOpen, MagnifyingGlass, ArrowRight, Envelope, Phone } from '@phosphor-icons/react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Link } from 'react-router-dom';

const HelpCenter = () => {
  const faqs = [
    { q: "How do I pay rent?", a: "Log into your portal, select Payments, and choose M-Pesa or Bank Transfer. You'll receive an instant blockchain-verified receipt." },
    { q: "What is a Blockchain Receipt?", a: "It is a digital certificate that proves your payment occurred. It cannot be deleted or altered by the landlord, giving you legal protection." },
    { q: "How do I list a property?", a: "Register as an Agent or Landlord, wait for account verification, then click 'Add Property' in your dashboard." }
  ];

  const handleContactEmail = () => {
    window.location.href = `mailto:${import.meta.env.VITE_SUPPORT_EMAIL || 'Barrackoyoo0@gmail.com'}?subject=Support Request`;
  };

  const handleContactPhone = () => {
    window.location.href = `tel:${(import.meta.env.VITE_SUPPORT_PHONE || '+254791087502').replace(/\s/g, '')}`;
  };

  return (
    <div className="min-h-screen bg-background font-sans">
      <nav className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <BrandLogo />
          <Link to="/" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">
            Back to Home
          </Link>
        </div>
      </nav>

      <main className="pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-4xl md:text-5xl font-heading font-black text-text-primary mb-6">
              How can we help you?
            </h1>
            <div className="relative max-w-xl mx-auto">
              <MagnifyingGlass size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search for articles, guides..."
                className="pl-12 py-7 rounded-2xl bg-surface border-border shadow-sm focus:ring-primary h-14"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-20">
            <Link
              to="/register"
              className="p-8 rounded-3xl bg-surface-alt border border-border flex flex-col items-center text-center group cursor-pointer hover:bg-surface/50 transition-colors"
            >
              <BookOpen size={40} className="text-primary mb-4" />
              <h3 className="text-xl font-bold mb-2">Knowledge Base</h3>
              <p className="text-sm text-text-secondary leading-relaxed mb-4">Read our detailed guides on managing properties and legal compliance.</p>
              <ArrowRight size={20} className="text-primary group-hover:translate-x-1 transition-transform" />
            </Link>

            <div
              onClick={handleContactEmail}
              className="p-8 rounded-3xl bg-surface-alt border border-border flex flex-col items-center text-center group cursor-pointer hover:bg-surface/50 transition-colors"
            >
              <ChatTeardropText size={40} className="text-success mb-4" />
              <h3 className="text-xl font-bold mb-2">Speak to Support</h3>
              <p className="text-sm text-text-secondary leading-relaxed mb-4">Available 24/7 for critical payment and access issues within Kenya.</p>
              <ArrowRight size={20} className="text-success group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          <section className="mb-20">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-heading font-black flex items-center gap-2 text-text-primary">
                <Question size={24} className="text-primary" />
                Frequently Asked Questions
              </h2>
            </div>
            <div className="space-y-4">
              {faqs.map((faq, i) => (
                <div key={i} className="p-6 rounded-2xl bg-surface border border-border group hover:border-primary/30 transition-colors">
                  <h4 className="font-bold text-text-primary mb-2 italic">"{faq.q}"</h4>
                  <p className="text-text-secondary text-sm leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>

          <footer className="p-10 rounded-[40px] bg-surface-alt border border-border flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="text-center md:text-left">
              <h3 className="text-xl font-bold text-text-primary mb-1">Still need help?</h3>
              <p className="text-sm text-text-secondary font-medium">Our team usually responds within 1 hour.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
              <Button
                variant="outline"
                onClick={handleContactEmail}
                className="rounded-xl flex items-center justify-center gap-2 py-6 px-6 border-border hover:bg-surface"
              >
                <Envelope size={18} />
                barrackoyoo0@gmail.com
              </Button>
              <Button
                onClick={handleContactPhone}
                className="bg-primary text-white hover:bg-primary-hover rounded-xl flex items-center justify-center gap-2 py-6 px-6 shadow-lg"
              >
                <Phone size={18} />
                {import.meta.env.VITE_SUPPORT_PHONE || '+254791087502'}
              </Button>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default HelpCenter;
