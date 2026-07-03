import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { publicAPI } from '../../services/api';
import { PropertyCard } from '../../components/ui/PropertyCard';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Buildings, MagnifyingGlass, MapPin, CurrencyDollar, ShieldCheck,
  SealCheck, ArrowRight, ArrowUpRight, Star, CheckCircle, House,
  Receipt, Users, Phone, Envelope,
} from '@phosphor-icons/react';

/* ──────────────────────────────────────────────
   SCROLL ANIMATION ENGINE
────────────────────────────────────────────── */
function useInView(rootMargin = '0px 0px -80px 0px') {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVis(true); io.disconnect(); }
    }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, vis];
}

const easings = {
  spring: 'cubic-bezier(0.22, 1, 0.36, 1)',
  smooth: 'cubic-bezier(0.4, 0, 0.2, 1)',
};

function Reveal({ children, delay = 0, y = 40, x = 0, scale = 1, opacity = true, duration = 800, className = '' }) {
  const [ref, vis] = useInView();
  return (
    <div ref={ref} className={className} style={{
      opacity: vis ? 1 : (opacity ? 0 : 1),
      transform: vis ? 'none' : `translateY(${y}px) translateX(${x}px) scale(${scale})`,
      transition: `opacity ${duration}ms ${easings.smooth} ${delay}ms, transform ${duration}ms ${easings.spring} ${delay}ms`,
      willChange: 'transform, opacity',
    }}>
      {children}
    </div>
  );
}

function RevealLine({ delay = 0 }) {
  const [ref, vis] = useInView();
  return (
    <div ref={ref} style={{
      height: 2, background: 'linear-gradient(90deg, #10b981, #3b82f6)',
      width: vis ? '80px' : '0px',
      transition: `width 800ms ${easings.spring} ${delay}ms`,
      borderRadius: 99,
    }} />
  );
}

function AnimatedNumber({ end, suffix = '', prefix = '' }) {
  const [val, setVal] = useState(0);
  const [ref, vis] = useInView();
  useEffect(() => {
    if (!vis) return;
    let raf, startTime;
    const duration = 2000;
    const animate = (ts) => {
      if (!startTime) startTime = ts;
      const p = Math.min((ts - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      setVal(Math.round(end * eased));
      if (p < 1) raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [vis, end]);
  return <span ref={ref}>{prefix}{val.toLocaleString()}{suffix}</span>;
}

/* ──────────────────────────────────────────────
   DATA
────────────────────────────────────────────── */
const FEATURES = [
  { icon: ShieldCheck, title: 'Title Deed Verified', desc: 'Every listing cross-referenced with official Kenya land registry before going live.', accent: '#10b981' },
  { icon: CurrencyDollar, title: 'M-Pesa Payments', desc: 'Pay rent directly via M-Pesa STK push. No middlemen, instant receipts on your phone.', accent: '#3b82f6' },
  { icon: SealCheck, title: 'Digital Leases', desc: 'Legally binding agreements generated and signed online. No printing, no queues.', accent: '#8b5cf6' },
  { icon: Receipt, title: 'Smart Billing', desc: 'Automated SMS reminders 2 days before rent due — never miss a payment deadline.', accent: '#f59e0b' },
];

const STEPS = [
  { n: '01', icon: MagnifyingGlass, title: 'Browse & Discover', desc: 'Explore verified listings filtered by location, type, and budget across Kenya.' },
  { n: '02', icon: SealCheck, title: 'Sign Your Lease', desc: 'Review and sign your digital agreement in minutes — completely paperless.' },
  { n: '03', icon: CurrencyDollar, title: 'Pay via M-Pesa', desc: 'Simple STK push to your phone. Get an instant receipt, always on the record.' },
];

const TESTIMONIALS = [
  { name: 'Amina Waweru', role: 'Tenant · Kilimani', text: 'Moving into my apartment was completely stress-free. Digital lease, SMS reminders before due date. Absolutely brilliant.', av: 'AW', c: '#10b981' },
  { name: 'David Otieno', role: 'Landlord · Westlands', text: 'Managing 3 properties used to be a nightmare. Now I get M-Pesa rent, automated receipts, and instant tenant scores.', av: 'DO', c: '#3b82f6' },
  { name: 'Sarah Njoki', role: 'Tenant · Lavington', text: 'Found my apartment in under a week. Verified title deed, clear charges, zero hidden costs. Nothing beats this.', av: 'SN', c: '#8b5cf6' },
];

const CATS = ['All', 'Apartment', 'House', 'Studio', 'Commercial'];

/* ──────────────────────────────────────────────
   COMPONENT
────────────────────────────────────────────── */
export default function Home() {
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('All');
  const [scrolled, setScrolled] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  
  // Autocomplete state
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  useEffect(() => {
    fetchProperties();
    const fn = () => { setScrolled(window.scrollY > 60); setScrollY(window.scrollY); };
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  // Debounced search for autocomplete
  useEffect(() => {
    if (!search || search.length < 2) {
      setSuggestions([]);
      return;
    }
    const delayDebounceFn = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const r = await publicAPI.getProperties({ search });
        setSuggestions(r.data.slice(0, 5)); // Limit to 5 suggestions
      } catch (err) {
        // ignore
      } finally {
        setLoadingSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const fetchProperties = async (params = {}) => {
    try { setLoading(true); const r = await publicAPI.getProperties(params); setProperties(r.data); }
    catch { toast.error('Failed to load listings'); }
    finally { setLoading(false); }
  };

  const doSearch = (e) => {
    if (e) e.preventDefault();
    const params = new URLSearchParams();
    if (search) params.append('q', search);
    if (location) params.append('location', location);
    if (category !== 'All') params.append('type', category.toLowerCase());
    navigate(`/properties?${params.toString()}`);
  };

  const doCat = (c) => {
    setCategory(c);
    const params = new URLSearchParams();
    if (search) params.append('q', search);
    if (location) params.append('location', location);
    if (c !== 'All') params.append('type', c.toLowerCase());
    navigate(`/properties?${params.toString()}`);
  };

  return (
    <div className="min-h-screen font-sans overflow-x-hidden" style={{ background: 'hsl(var(--background))' }}>

      {/* ══ NAV ══ */}
      <nav
        className={`fixed top-0 w-full z-[100] transition-all duration-400 ${scrolled ? 'glass-header' : ''}`}
        style={scrolled ? undefined : {
          background: 'transparent',
          borderBottom: '1px solid transparent',
          boxShadow: 'none',
        }}
      >
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <BrandLogo />
          <div className="hidden md:flex items-center gap-8">
            {[['Features', '#features'], ['Listings', '#listings'], ['Reviews', '#reviews']].map(([n, h]) => (
              <a key={n} href={h} className="text-sm font-semibold transition-colors duration-200"
                style={{ color: scrolled ? 'hsl(var(--text-secondary))' : 'rgba(255,255,255,0.8)' }}
                onMouseEnter={e => e.target.style.color = '#10b981'}
                onMouseLeave={e => e.target.style.color = scrolled ? 'hsl(var(--text-secondary))' : 'rgba(255,255,255,0.8)'}>
                {n}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login"
              className="h-10 px-5 flex items-center justify-center rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-95"
              style={{ background: 'linear-gradient(135deg,#10b981,#059669)', boxShadow: '0 2px 16px rgba(16,185,129,0.4)' }}>
              Login
            </Link>
          </div>
        </div>
      </nav>

      {/* ══ HERO ══ */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Background photo */}
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1920&auto=format&fit=crop&q=85"
            alt="Luxury real estate"
            className="w-full h-full object-cover"
            style={{ transform: `scale(1.08) translateY(${scrollY * 0.25}px)`, transformOrigin: 'center top', transition: 'transform 0.05s linear' }}
            onError={e => { e.target.src = 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1920&auto=format&fit=crop&q=85'; }}
          />
          {/* Layered overlays */}
          <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(5,10,15,0.88) 0%, rgba(5,10,15,0.55) 60%, rgba(5,10,15,0.78) 100%)' }} />
          <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 15% 60%, rgba(16,185,129,0.22) 0%, transparent 50%)' }} />
          {/* Grid */}
          <div className="absolute inset-0" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.03) 1px,transparent 1px)',
            backgroundSize: '72px 72px',
          }} />
        </div>

        {/* Orbs */}
        <div className="absolute top-1/4 right-[10%] w-72 h-72 rounded-full blur-3xl pointer-events-none" style={{ background: 'rgba(16,185,129,0.12)', animation: 'orb 7s ease-in-out infinite alternate' }} />
        <div className="absolute bottom-1/4 left-[8%] w-80 h-80 rounded-full blur-3xl pointer-events-none" style={{ background: 'rgba(59,130,246,0.10)', animation: 'orb 9s ease-in-out 2s infinite alternate' }} />

        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-16 flex flex-col lg:flex-row items-center gap-16">
          {/* Left: text */}
          <div className="flex-1 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-8 glass-hero-badge"
              style={{ animation: 'fadeDown 0.8s ease both' }}>
              <SealCheck size={15} weight="fill" style={{ color: '#10b981' }} />
              <span className="text-xs font-bold tracking-wide" style={{ color: '#10b981' }}>Kenya's #1 Verified Property Platform</span>
            </div>

            <h1 className="font-heading font-black text-white mb-6 tracking-tight leading-[1.05]"
              style={{ fontSize: 'clamp(2.8rem, 6vw, 5.5rem)', animation: 'fadeUp 1s ease 0.1s both' }}>
              Find Your<br />
              <span style={{ color: '#10b981', filter: 'drop-shadow(0 0 40px rgba(16,185,129,0.5))' }}>Perfect Home</span><br />
              in Kenya
            </h1>

            <p className="text-lg mb-10 leading-relaxed max-w-xl"
              style={{ color: 'rgba(255,255,255,0.62)', animation: 'fadeUp 1s ease 0.25s both' }}>
              Verified listings. Digital leases. M-Pesa payments.<br />The complete real estate ecosystem for East Africa.
            </p>

            {/* CTA row */}
            <div className="flex flex-wrap gap-4 justify-center lg:justify-start" style={{ animation: 'fadeUp 1s ease 0.4s both' }}>
              <button onClick={() => navigate('/get-started')}
                className="h-14 px-8 rounded-2xl font-black text-gray-900 flex items-center gap-2 transition-all hover:opacity-90 active:scale-95"
                style={{ background: 'linear-gradient(135deg,#10b981,#34d399)', boxShadow: '0 8px 32px rgba(16,185,129,0.5)', fontSize: '1rem' }}>
                Get Started Free <ArrowUpRight size={20} />
              </button>
              <a href="#listings"
                className="h-14 px-8 rounded-2xl font-bold flex items-center gap-2 transition-all glass-btn-outline"
                style={{ fontSize: '1rem' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                View Listings
              </a>
            </div>

            {/* Trust row */}
            <div className="flex flex-wrap items-center gap-6 mt-10 justify-center lg:justify-start" style={{ animation: 'fadeUp 1s ease 0.55s both' }}>
              {[{ n: '2,400+', l: 'Properties' }, { n: '18K+', l: 'Tenants' }, { n: '99.8%', l: 'Verified' }].map((s, i) => (
                <div key={i} className="text-center">
                  <p className="text-white font-black text-xl">{s.n}</p>
                  <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.45)' }}>{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: search card */}
          <div className="flex-shrink-0 w-full max-w-md lg:max-w-sm" style={{ animation: 'fadeLeft 1s ease 0.3s both' }}>
            <div className="p-6 rounded-3xl glass-dark">
              <p className="text-white font-bold text-lg mb-5">Find a Property</p>
              <form onSubmit={doSearch} className="space-y-3">
                <div className="relative">
                  <MagnifyingGlass size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#10b981' }} />
                  <input className="w-full h-12 pl-10 pr-4 rounded-xl text-white placeholder-white/40 text-sm outline-none glass-input"
                    placeholder="Search title, type, features..."
                    value={search} 
                    onChange={e => { setSearch(e.target.value); setShowSuggestions(true); }}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  />
                  
                  {/* Autocomplete Dropdown */}
                  <AnimatePresence>
                    {showSuggestions && search.length >= 2 && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute top-full left-0 w-full mt-2 glass-dark border border-white/10 rounded-xl overflow-hidden z-50 shadow-2xl"
                      >
                        {loadingSuggestions ? (
                          <div className="p-4 text-center text-white/50 text-xs">Searching...</div>
                        ) : suggestions.length > 0 ? (
                          <div className="max-h-60 overflow-y-auto custom-scrollbar">
                            {suggestions.map(s => (
                              <div 
                                key={s.property_id}
                                className="px-4 py-3 hover:bg-white/10 cursor-pointer border-b border-white/5 last:border-0 transition-colors"
                                onClick={() => {
                                  setSearch(s.title);
                                  setShowSuggestions(false);
                                }}
                              >
                                <p className="text-sm font-bold text-white truncate">{s.title}</p>
                                <p className="text-xs text-white/50 truncate flex items-center gap-1 mt-0.5">
                                  <MapPin size={12} /> {s.location} &middot; {s.property_type}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-4 text-center text-white/50 text-xs">No matching properties</div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <div className="relative">
                  <MapPin size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#10b981' }} />
                  <input className="w-full h-12 pl-10 pr-4 rounded-xl text-white placeholder-white/40 text-sm outline-none glass-input"
                    placeholder="Nairobi, Westlands, Kilimani..."
                    value={location} onChange={e => setLocation(e.target.value)} />
                </div>
                {/* Quick chips */}
                <div className="flex flex-wrap gap-2">
                  {['Nairobi', 'Westlands', 'Kilimani', 'Lavington'].map(l => (
                    <button key={l} type="button" onClick={() => { setLocation(l); fetchProperties({ location: l }); }}
                      className="px-3 py-1 rounded-full text-xs font-bold transition-all glass-chip"
                      style={{ color: 'rgba(255,255,255,0.65)' }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = '#10b981'; e.currentTarget.style.color = '#10b981'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; e.currentTarget.style.color = 'rgba(255,255,255,0.65)'; }}>
                      {l}
                    </button>
                  ))}
                </div>
                <button type="submit" className="w-full h-12 rounded-xl font-bold text-sm text-gray-900 flex items-center justify-center gap-2 transition-all active:scale-95"
                  style={{ background: 'linear-gradient(135deg,#10b981,#059669)', boxShadow: '0 4px 20px rgba(16,185,129,0.4)' }}>
                  Search Properties <ArrowRight size={16} />
                </button>
              </form>
              {/* Property type filter */}
              <div className="mt-4 flex flex-wrap gap-2">
                {CATS.map(c => (
                  <button key={c} onClick={() => doCat(c)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                    style={category === c
                      ? { background: '#10b981', color: 'white' }
                      : { background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.1)' }}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-48 pointer-events-none"
          style={{ background: 'linear-gradient(to top, hsl(var(--background)), transparent)' }} />
      </section>

      {/* ══ STATS ══ */}
      <section style={{ background: 'linear-gradient(135deg,hsl(164,50%,11%),hsl(164,40%,17%))' }} className="py-20 relative overflow-hidden">
        <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(16,185,129,0.12) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(255,255,255,0.02) 0%, transparent 50%)' }} />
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

      {/* ══ FEATURES ══ */}
      <section id="features" className="py-28 relative overflow-hidden" style={{ background: 'hsl(var(--background))' }}>
        <div className="absolute pointer-events-none inset-0" style={{
          background: 'radial-gradient(ellipse at 80% 20%, rgba(139,92,246,0.05) 0%, transparent 50%), radial-gradient(ellipse at 20% 80%, rgba(16,185,129,0.05) 0%, transparent 50%)',
        }} />
        <div className="max-w-7xl mx-auto px-6 relative">
          <Reveal className="mb-4"><RevealLine /></Reveal>
          <Reveal delay={100} className="mb-4">
            <p className="text-sm font-bold uppercase tracking-widest mt-4" style={{ color: '#10b981' }}>Why RentChain</p>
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
                  <div className="flex items-center gap-1 text-xs font-bold mt-5 transition-all duration-300 opacity-0 group-hover:opacity-100"
                    style={{ color: f.accent }}>
                    Learn more <ArrowRight size={11} />
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══ LISTINGS ══ */}
      <section id="listings" className="py-28" style={{ background: 'hsl(var(--background))' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
            <div>
              <Reveal><RevealLine /></Reveal>
              <Reveal delay={100}><p className="text-sm font-bold uppercase tracking-widest mt-4 mb-3" style={{ color: '#10b981' }}>Live Now</p></Reveal>
              <Reveal delay={150}><h2 className="text-4xl md:text-5xl font-heading font-black" style={{ color: 'hsl(var(--text-primary))' }}>Featured Properties</h2></Reveal>
            </div>
            <Reveal delay={200}>
              <div className="flex gap-2 p-1 rounded-xl glass-panel">
                {CATS.map(c => (
                  <button key={c} onClick={() => doCat(c)}
                    className="px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap"
                    style={category === c
                      ? { background: '#10b981', color: 'white', boxShadow: '0 2px 12px rgba(16,185,129,0.4)' }
                      : { color: 'hsl(var(--text-secondary))' }}>
                    {c}
                  </button>
                ))}
              </div>
            </Reveal>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="rounded-3xl border border-border overflow-hidden" style={{ height: 400 }}>
                  <div className="h-52 animate-pulse" style={{ background: 'hsl(var(--surface-alt))' }} />
                  <div className="p-5 space-y-3">
                    <div className="rounded animate-pulse" style={{ height: 12, width: '75%', background: 'hsl(var(--surface-alt))' }} />
                    <div className="rounded animate-pulse" style={{ height: 12, width: '50%', background: 'hsl(var(--surface-alt))' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : properties.length === 0 ? (
            <Reveal>
              <div className="text-center py-28 rounded-3xl border-2 border-dashed" style={{ borderColor: 'hsl(var(--border))', background: 'hsl(var(--surface-alt))' }}>
                <Buildings size={64} className="mx-auto mb-5 opacity-20" style={{ color: 'hsl(var(--text-secondary))' }} />
                <h3 className="text-2xl font-heading font-black mb-2" style={{ color: 'hsl(var(--text-primary))' }}>No listings yet</h3>
                <p style={{ color: 'hsl(var(--text-secondary))' }}>Properties are being verified. Check back soon.</p>
              </div>
            </Reveal>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {properties.map((prop, i) => (
                <Reveal key={prop.property_id} delay={Math.min(i * 80, 400)}>
                  <PropertyCard property={prop} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ══ TESTIMONIALS ══ */}
      <section id="reviews" className="py-28 relative overflow-hidden" style={{ background: 'hsl(var(--surface-alt))' }}>
        <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg,transparent,rgba(16,185,129,0.3),transparent)' }} />
        <div className="max-w-7xl mx-auto px-6 relative">
          <Reveal><RevealLine /></Reveal>
          <Reveal delay={100}><p className="text-sm font-bold uppercase tracking-widest mt-4 mb-4" style={{ color: '#10b981' }}>Real Stories</p></Reveal>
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

      {/* ══ CTA ══ */}
      <section className="py-32 relative overflow-hidden" style={{ background: 'linear-gradient(135deg,hsl(164,50%,9%),hsl(164,40%,15%))' }}>
        <div className="absolute inset-0" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.025) 1px,transparent 1px)',
          backgroundSize: '60px 60px',
        }} />
        <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg,transparent,rgba(16,185,129,0.5),transparent)' }} />
        <div className="absolute top-1/2 left-1/4 w-96 h-96 rounded-full blur-3xl -translate-y-1/2 pointer-events-none" style={{ background: 'rgba(16,185,129,0.1)' }} />
        <div className="absolute top-1/2 right-1/4 w-80 h-80 rounded-full blur-3xl -translate-y-1/2 pointer-events-none" style={{ background: 'rgba(59,130,246,0.08)' }} />

        <Reveal className="relative max-w-4xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border mb-8 text-xs font-bold"
            style={{ background: 'rgba(16,185,129,0.12)', borderColor: 'rgba(16,185,129,0.25)', color: '#10b981' }}>
            🏠 Join 18,000+ Kenyans Today
          </div>
          <h2 className="font-heading font-black text-white mb-6 leading-tight" style={{ fontSize: 'clamp(2.2rem, 5vw, 4.5rem)' }}>
            Your Dream Home<br />Starts Here
          </h2>
          <p className="mb-12 max-w-lg mx-auto text-lg" style={{ color: 'rgba(255,255,255,0.5)' }}>
            Free to sign up. Always transparent. Real homes, real landlords.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => navigate('/get-started')}
              className="h-14 px-10 rounded-2xl text-base font-black text-gray-900 flex items-center gap-2 justify-center transition-all hover:opacity-90 active:scale-95"
              style={{ background: 'linear-gradient(135deg,#10b981,#34d399)', boxShadow: '0 8px 32px rgba(16,185,129,0.45)' }}>
              Get Started Free <ArrowUpRight size={20} />
            </button>
            <Link to="/login">
              <button className="h-14 px-10 rounded-2xl text-base font-bold text-white flex items-center gap-2 transition-all"
                style={{ border: '2px solid rgba(255,255,255,0.15)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                Sign In
              </button>
            </Link>
          </div>
        </Reveal>
      </section>

      <PublicFooter />

      <style>{`
        @keyframes fadeDown { from{opacity:0;transform:translateY(-16px)} to{opacity:1;transform:none} }
        @keyframes fadeUp   { from{opacity:0;transform:translateY(32px)}  to{opacity:1;transform:none} }
        @keyframes fadeLeft { from{opacity:0;transform:translateX(48px)}  to{opacity:1;transform:none} }
        @keyframes orb { from{transform:translateY(0) scale(1)} to{transform:translateY(-28px) scale(1.06)} }
      `}</style>
    </div>
  );
}
