import React from 'react';
import { Link } from 'react-router-dom';
import { Question, ChatTeardropText, BookOpen, MagnifyingGlass, ArrowRight, Envelope, Phone } from '@phosphor-icons/react';
import { Input } from '../../../../components/ui/input';
import { Button } from '../../../../components/ui/button';

export const FAQS = [
  { q: 'How do I pay rent?', a: "Log into your portal, select Payments, and choose M-Pesa or Bank Transfer. You'll receive an instant digital receipt." },
  { q: 'What is a Digital Receipt?', a: 'A digital certificate that proves your payment occurred. It cannot be deleted or altered by the landlord, giving you full legal protection.' },
  { q: 'How do I list a property?', a: "Register as an Agent or Landlord, wait for account verification, then click 'Add Property' in your dashboard." },
];

export function HelpSearchBar() {
  return (
    <div className="text-center mb-16">
      <h1 className="text-4xl md:text-5xl font-heading font-black text-text-primary mb-6">How can we help you?</h1>
      <div className="relative max-w-xl mx-auto">
        <MagnifyingGlass size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search for articles, guides..." className="pl-12 py-7 rounded-2xl bg-surface border-border shadow-sm focus:ring-primary h-14" />
      </div>
    </div>
  );
}

export function HelpCategories({ onEmail }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-20">
      <Link to="/register" className="p-8 rounded-3xl glass-panel flex flex-col items-center text-center group cursor-pointer hover:bg-surface/50 transition-colors">
        <BookOpen size={40} className="text-primary mb-4" />
        <h3 className="text-xl font-bold mb-2">Knowledge Base</h3>
        <p className="text-sm text-text-secondary leading-relaxed mb-4">Read our detailed guides on managing properties and legal compliance.</p>
        <ArrowRight size={20} className="text-primary group-hover:translate-x-1 transition-transform" />
      </Link>
      <div onClick={onEmail} className="p-8 rounded-3xl glass-panel flex flex-col items-center text-center group cursor-pointer hover:bg-surface/50 transition-colors">
        <ChatTeardropText size={40} className="text-success mb-4" />
        <h3 className="text-xl font-bold mb-2">Speak to Support</h3>
        <p className="text-sm text-text-secondary leading-relaxed mb-4">Available during business hours for payment and access issues within Kenya.</p>
        <ArrowRight size={20} className="text-success group-hover:translate-x-1 transition-transform" />
      </div>
    </div>
  );
}

export function FaqList() {
  return (
    <section className="mb-20">
      <h2 className="text-2xl font-heading font-black flex items-center gap-2 text-text-primary mb-8">
        <Question size={24} className="text-primary" />Frequently Asked Questions
      </h2>
      <div className="space-y-4">
        {FAQS.map((faq, i) => (
          <div key={i} className="p-6 rounded-2xl glass-panel hover:border-primary/30 transition-colors">
            <h4 className="font-bold text-text-primary mb-2 italic">"{faq.q}"</h4>
            <p className="text-text-secondary text-sm leading-relaxed">{faq.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function HelpContactFooter({ onEmail, onPhone }) {
  return (
    <footer className="p-10 rounded-[40px] glass-card flex flex-col md:flex-row justify-between items-center gap-8">
      <div className="text-center md:text-left">
        <h3 className="text-xl font-bold text-text-primary mb-1">Still need help?</h3>
        <p className="text-sm text-text-secondary font-medium">Our team usually responds within 1 hour.</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
        <Button variant="outline" onClick={onEmail} className="rounded-xl flex items-center justify-center gap-2 py-6 px-6 border-border hover:bg-surface">
          <Envelope size={18} /> support@rentchain.co.ke
        </Button>
        <Button onClick={onPhone} className="bg-primary text-white hover:bg-primary/90 rounded-xl flex items-center justify-center gap-2 py-6 px-6 shadow-lg">
          <Phone size={18} /> +254 791 087 502
        </Button>
      </div>
    </footer>
  );
}