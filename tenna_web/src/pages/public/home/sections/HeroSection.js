import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../../../components/ui/BrandLogo';
import { ThemeToggle } from '../../../../components/ui/ThemeToggle';
import { CurrencySwitcher } from '../../../../components/ui/CurrencySwitcher';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlass, MapPin, SealCheck, ArrowRight, ArrowUpRight,
} from '@phosphor-icons/react';

const CATS = [
  { id: 'All', label: 'All' },
  { id: 'rental', label: 'For Rent' },
  { id: 'bnb', label: 'Short Stay & BnB' },
  { id: 'sale', label: 'For Sale' },
  { id: 'apartment', label: 'Apartment' }
];

export default function HeroSection({
  scrolled, scrollY, search, setSearch, location, setLocation,
  category, setCategory, suggestions, showSuggestions, setShowSuggestions,
  loadingSuggestions, doSearch, doCat, fetchProperties,
}) {
  return (
    <>
      {/* NAV */}
      <nav
        className={`fixed top-0 w-full z-[100] transition-all duration-300 ${scrolled ? 'glass-header' : 'bg-transparent border-b border-transparent shadow-none'}`}
      >
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <Link to="/register"
              className="hidden md:flex h-10 px-4 items-center justify-center rounded-xl text-sm font-bold text-text-primary bg-card/75 hover:bg-card border border-border/80 dark:text-white dark:bg-white/10 dark:hover:bg-white/20 dark:border-white/20 transition-all active:scale-95 backdrop-blur-md shadow-sm">
              List Property / Agency
            </Link>
            <CurrencySwitcher />
            <ThemeToggle />
            <Link to="/login"
              className="h-10 px-5 flex items-center justify-center rounded-xl text-sm font-bold text-white bg-primary hover:bg-primary/90 transition-all active:scale-95 shadow-md shadow-primary/20">
              Login
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden transition-colors duration-500">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1920&auto=format&fit=crop&q=85"
            alt="Luxury real estate"
            className="w-full h-full object-cover transition-transform duration-75"
            style={{ transform: `scale(1.08) translateY(${scrollY * 0.25}px)`, transformOrigin: 'center top' }}
            onError={e => { e.target.src = 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1920&auto=format&fit=crop&q=85'; }}
          />

          {/* Light Mode Architectural Daylight Overlays */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#F7F9F7]/96 via-[#F0F4F1]/82 to-[#F7F9F7]/94 dark:hidden transition-opacity duration-500" />
          <div className="absolute inset-0 dark:hidden" style={{ background: 'radial-gradient(ellipse at 15% 55%, rgba(30,58,47,0.09) 0%, transparent 60%)' }} />
          <div className="absolute inset-0 dark:hidden" style={{
            backgroundImage: 'linear-gradient(rgba(30,58,47,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(30,58,47,0.035) 1px, transparent 1px)',
            backgroundSize: '72px 72px',
          }} />

          {/* Dark Mode Luxury Dusk/Midnight Forest Overlays */}
          <div className="absolute inset-0 hidden dark:block transition-opacity duration-500" style={{ background: 'linear-gradient(135deg, rgba(5,10,15,0.92) 0%, rgba(10,18,14,0.65) 60%, rgba(5,10,15,0.88) 100%)' }} />
          <div className="absolute inset-0 hidden dark:block" style={{ background: 'radial-gradient(ellipse at 15% 60%, rgba(30,58,47,0.35) 0%, transparent 50%)' }} />
          <div className="absolute inset-0 hidden dark:block" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
            backgroundSize: '72px 72px',
          }} />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-16 flex flex-col lg:flex-row items-center gap-16">
          {/* Left: copy */}
          <div className="flex-1 text-center lg:text-left">


            <h1 className="font-heading font-black text-text-primary dark:text-white mb-6 tracking-tight leading-[1.05] transition-colors"
              style={{ fontSize: 'clamp(2.8rem, 6vw, 5.5rem)', animation: 'fadeUp 1s ease 0.1s both' }}>
              Find Your<br />
              <span className="text-emerald-600 dark:text-emerald-400 drop-shadow-sm">Perfect Home</span><br />
              in Kenya
            </h1>

            <p className="text-lg mb-10 leading-relaxed max-w-xl text-text-secondary dark:text-white/70 transition-colors"
              style={{ animation: 'fadeUp 1s ease 0.25s both' }}>
              Verified listings. Digital leases. M-Pesa payments.<br />The complete real estate ecosystem for East Africa.
            </p>

            <div className="flex flex-wrap gap-4 justify-center lg:justify-start" style={{ animation: 'fadeUp 1s ease 0.4s both' }}>
              <Link to="/get-started"
                className="h-14 px-8 rounded-2xl font-black bg-primary text-primary-foreground flex items-center gap-2 transition-all hover:bg-primary/90 active:scale-95 shadow-lg shadow-primary/20 text-base"
              >
                Get Started Free <ArrowUpRight size={20} />
              </Link>
              <Link to="/properties"
                className="h-14 px-8 rounded-2xl font-bold flex items-center gap-2 transition-all border border-border/80 bg-card/60 hover:bg-card text-text-primary dark:border-white/20 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 text-base backdrop-blur-md shadow-sm"
              >
                View All Listings <ArrowRight size={20} />
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 mt-10 justify-center lg:justify-start" style={{ animation: 'fadeUp 1s ease 0.55s both' }}>
              {[{ n: '2,400+', l: 'Properties' }, { n: '18K+', l: 'Tenants' }, { n: '99.8%', l: 'Verified' }].map((s, i) => (
                <div key={i} className="text-center">
                  <p className="font-black text-xl text-text-primary dark:text-white transition-colors">{s.n}</p>
                  <p className="text-xs font-bold uppercase tracking-wider text-text-secondary dark:text-white/50 transition-colors">{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: search card */}
          <div className="flex-shrink-0 w-full max-w-md lg:max-w-sm" style={{ animation: 'fadeLeft 1s ease 0.3s both' }}>
            <div className="p-6 rounded-3xl bg-card/90 dark:bg-black/80 backdrop-blur-2xl border border-border/70 dark:border-white/20 shadow-2xl shadow-emerald-950/10 dark:shadow-black/70 transition-all duration-300">
              <p className="text-text-primary dark:text-white font-heading font-black text-xl mb-5 flex items-center gap-2 transition-colors">
                <MagnifyingGlass size={22} className="text-emerald-600 dark:text-emerald-400" />
                Find a Property
              </p>
              <form onSubmit={doSearch} className="space-y-4">
                <div className="relative">
                  <MagnifyingGlass size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary/70 dark:text-white/70" />
                  <input className="w-full h-12 pl-11 pr-4 rounded-xl text-sm outline-none text-text-primary placeholder:text-text-secondary/60 bg-surface-alt/75 border border-border/80 focus:border-primary focus:bg-card dark:text-white dark:placeholder-white/60 dark:bg-white/10 dark:border-white/20 dark:focus:border-emerald-400 dark:focus:bg-white/15 transition-all font-medium"
                    placeholder="Search title, type, features..."
                    value={search}
                    onChange={e => { setSearch(e.target.value); setShowSuggestions(true); }}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  />
                  <AnimatePresence>
                    {showSuggestions && search.length >= 2 && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                        className="absolute top-full left-0 w-full mt-2 bg-card dark:bg-neutral-900 border border-border dark:border-white/20 rounded-xl overflow-hidden z-50 shadow-2xl transition-colors"
                      >
                        {loadingSuggestions ? (
                          <div className="p-4 text-center text-text-secondary dark:text-white/70 text-xs">Searching...</div>
                        ) : suggestions.length > 0 ? (
                          <div className="max-h-60 overflow-y-auto custom-scrollbar">
                            {suggestions.map(s => (
                              <div key={s.property_id}
                                className="px-4 py-3 hover:bg-surface-alt/80 dark:hover:bg-white/10 cursor-pointer border-b border-border/50 dark:border-white/10 last:border-0 transition-colors"
                                onClick={() => { setSearch(s.title); setShowSuggestions(false); }}>
                                <p className="text-sm font-bold text-text-primary dark:text-white truncate">{s.title}</p>
                                <p className="text-xs text-text-secondary dark:text-white/70 truncate flex items-center gap-1 mt-0.5">
                                  <MapPin size={12} className="text-emerald-600 dark:text-emerald-400" /> {s.location} &middot; {s.property_type}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-4 text-center text-text-secondary dark:text-white/70 text-xs">No matching properties</div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="relative">
                  <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary/70 dark:text-white/70" />
                  <input className="w-full h-12 pl-11 pr-4 rounded-xl text-sm outline-none text-text-primary placeholder:text-text-secondary/60 bg-surface-alt/75 border border-border/80 focus:border-primary focus:bg-card dark:text-white dark:placeholder-white/60 dark:bg-white/10 dark:border-white/20 dark:focus:border-emerald-400 dark:focus:bg-white/15 transition-all font-medium"
                    placeholder="Nairobi, Westlands, Kilimani..."
                    value={location} onChange={e => setLocation(e.target.value)} />
                </div>

                <div className="flex flex-wrap gap-2">
                  {['Nairobi', 'Westlands', 'Kilimani', 'Lavington'].map(l => (
                    <button key={l} type="button" onClick={() => { setLocation(l); fetchProperties({ location: l }); }}
                      className="px-3 py-1.5 rounded-full text-xs font-bold transition-all bg-surface-alt/90 hover:bg-primary hover:text-primary-foreground text-text-secondary border border-border/80 dark:bg-white/10 dark:hover:bg-emerald-700 dark:text-white dark:border-white/20">
                      {l}
                    </button>
                  ))}
                </div>

                <button type="submit" className="w-full h-12 rounded-xl font-bold text-sm bg-primary hover:bg-primary/90 text-white flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-primary/30">
                  Search Properties <ArrowRight size={16} />
                </button>
              </form>

              <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-border/60 dark:border-white/10">
                {CATS.map(c => {
                  const isSelected = category === c.id || (category === 'All' && c.id === 'All');
                  return (
                    <button key={c.id} onClick={() => doCat(c.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${isSelected
                          ? 'bg-primary text-white shadow-md'
                          : 'bg-surface-alt/90 hover:bg-surface-alt text-text-secondary border border-border/70 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white/90 dark:border-white/20'
                        }`}>
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Seamless bottom fade blending smoothly into next section in both light and dark mode */}
        <div className="absolute bottom-0 left-0 right-0 h-48 pointer-events-none transition-colors duration-500"
          style={{ background: 'linear-gradient(to top, hsl(var(--background)), transparent)' }} />
      </section>
    </>
  );
}
