import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Buildings,
  MapPin,
  House,
  TwitterLogo,
  InstagramLogo,
  LinkedinLogo,
  FacebookLogo,
  PaperPlaneTilt,
  Globe,
  Lifebuoy,
  BookOpen,
  UsersThree,
  SealCheck,
  ShieldCheck,
  Lock,
  Camera
} from '@phosphor-icons/react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { BrandLogo } from '../ui/BrandLogo';
import { publicAPI } from '../../services/api';
import { toast } from 'sonner';

export const PublicFooter = () => {
  const [email, setEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your email address');
      return;
    }
    
    setIsSubscribing(true);
    try {
      await publicAPI.subscribe(email);
      toast.success('Welcome to the Hub! You are now subscribed.');
      setEmail('');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Subscription failed. Please try again.');
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <footer className="relative bg-background border-t border-border pt-24 pb-12 font-sans overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-20">
          {/* Brand & Mission */}
          <div className="space-y-8">
            <BrandLogo />
            <p className="text-muted-foreground text-lg leading-relaxed font-medium">
              Africa's most trusted real estate ecosystem. We leverage blockchain technology to ensure every lease is transparent and every payment is secure.
            </p>
            <div className="flex gap-4">
              {[
                { icon: TwitterLogo, link: '#' },
                { icon: InstagramLogo, link: '#' },
                { icon: LinkedinLogo, link: '#' },
                { icon: FacebookLogo, link: '#' }
              ].map((social, i) => (
                <a key={i} href={social.link} className="w-12 h-12 rounded-xl bg-surface flex items-center justify-center hover:bg-primary hover:text-white transition-all duration-300 group border border-border shadow-sm">
                  <social.icon size={22} weight="fill" className="group-hover:scale-110 transition-transform text-muted-foreground group-hover:text-white" />
                </a>
              ))}
            </div>
          </div>

          {/* Explore Links */}
          <div>
            <h4 className="text-xl font-heading font-black mb-8 tracking-tight flex items-center gap-2 text-foreground">
              <MapPin size={24} className="text-primary" />
              Explore
            </h4>
            <ul className="space-y-4">
              {[
                { label: 'Long-term Rentals', icon: Buildings, path: '/properties' },
                { label: 'Short-term Stays', icon: Camera, path: '/properties?type=bnb' },
                { label: 'For Landlords', icon: UsersThree, path: '/get-started' },
                { label: 'Verified Agencies', icon: ShieldCheck, path: '/' },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.path}
                    className="text-muted-foreground hover:text-primary font-bold text-sm transition-colors flex items-center gap-3 group"
                  >
                    <item.icon size={18} className="text-primary opacity-70 group-hover:opacity-100 transition-opacity" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform Resources */}
          <div>
            <h4 className="text-xl font-heading font-black mb-8 tracking-tight flex items-center gap-2 text-foreground">
              <Lifebuoy size={24} className="text-primary" />
              Resources & Legal
            </h4>
            <ul className="space-y-3.5">
              {[
                { label: 'Register Account', icon: BookOpen, path: '/register' },
                { label: 'Privacy Policy', icon: Lock, path: '/privacy-policy' },
                { label: 'Terms of Service', icon: SealCheck, path: '/terms-of-service' },
                { label: 'Refund & Escrow Policy', icon: ShieldCheck, path: '/refund-policy' },
                { label: 'Cookie Policy', icon: Lifebuoy, path: '/cookie-policy' },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.path}
                    className="text-muted-foreground hover:text-primary font-bold text-xs transition-colors flex items-center gap-3 group"
                  >
                    <item.icon size={16} className="text-primary opacity-70 group-hover:opacity-100 transition-opacity" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div className="p-10 rounded-[2.5rem] glass-card relative overflow-hidden group shadow-2xl shadow-primary/5">
            {/* Decorative Glow */}
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-primary/10 blur-[80px] rounded-full group-hover:bg-primary/20 transition-all duration-700" />
            
            <h4 className="text-2xl font-heading font-black mb-4 relative z-10 text-text-primary tracking-tight">
              Weekly Property Hub
            </h4>
            <p className="text-sm text-text-secondary mb-8 font-medium leading-relaxed relative z-10 opacity-80">
              Join 5,000+ Kenyans receiving early access to <span className="text-primary font-bold italic">verified off-market</span> listings.
            </p>
            
            <form onSubmit={handleSubscribe} className="relative z-10 space-y-4">
              <div className="relative group/input">
                <PaperPlaneTilt 
                  size={20} 
                  weight="duotone"
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-primary transition-transform group-focus-within/input:scale-110 group-focus-within/input:rotate-12" 
                />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@email.com"
                  className="h-14 pl-12 bg-background/50 border-border/50 text-text-primary rounded-2xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-text-secondary/20 font-bold text-sm shadow-inner"
                  required
                />
              </div>
              <Button 
                type="submit"
                disabled={isSubscribing}
                className="w-full h-14 bg-gradient-to-r from-primary to-primary-hover hover:scale-[1.02] text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl shadow-primary/20 transition-all active:scale-95 border-none"
              >
                {isSubscribing ? 'Subscribing...' : 'Subscribe Now'}
              </Button>
              <p className="text-[10px] text-center text-text-secondary/40 font-bold uppercase tracking-widest">
                No spam. Unsubscribe anytime.
              </p>
            </form>
          </div>
        </div>

        {/* Business Details & Legal Bar */}
        <div className="pt-10 border-t border-border flex flex-col md:flex-row justify-between items-center gap-6 text-center md:text-left">
          <div className="space-y-1">
            <p className="text-muted-foreground/60 text-xs font-semibold">
              © {new Date().getFullYear()} Tenna Technologies Kenya Ltd. All rights reserved.
            </p>
            <p className="text-muted-foreground/40 text-[11px]">
              Nairobi, Kenya • Support: <a href="mailto:support@tenna.co.ke" className="hover:text-primary underline">support@tenna.co.ke</a> • Tel: <a href="tel:+254791087502" className="hover:text-primary underline">+254 791 087 502</a> • Kenya DPA 2019 Compliant
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-6">
            <Link to="/privacy-policy" className="text-muted-foreground/50 hover:text-primary text-[10px] font-black uppercase tracking-widest transition-colors">Privacy Policy</Link>
            <Link to="/terms-of-service" className="text-muted-foreground/50 hover:text-primary text-[10px] font-black uppercase tracking-widest transition-colors">Terms of Service</Link>
            <Link to="/refund-policy" className="text-muted-foreground/50 hover:text-primary text-[10px] font-black uppercase tracking-widest transition-colors">Refund Policy</Link>
            <Link to="/cookie-policy" className="text-muted-foreground/50 hover:text-primary text-[10px] font-black uppercase tracking-widest transition-colors">Cookie Policy</Link>
            <a href="mailto:support@tenna.co.ke" className="text-muted-foreground/50 hover:text-primary text-[10px] font-black uppercase tracking-widest transition-colors">Contact Us</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
