import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../../../../components/ui/BrandLogo';
import { ThemeToggle } from '../../../../components/ui/ThemeToggle';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlass, MapPin, SealCheck, ArrowRight, ArrowUpRight,
} from '@phosphor-icons/react';

const CATS = ['All', 'Apartment', 'House', 'Studio', 'Commercial'];

export default function HeroSection({
  scrolled, scrollY, search, setSearch, location, setLocation,
  category, setCategory, suggestions, showSuggestions, setShowSuggestions,
  loadingSuggestions, doSearch, doCat, fetchProperties,
}) {
  return (
    <>
      {/* NAV */}
      <nav
        className={`fixed top-0 w-full z-[100] transition-all duration-400 ${scrolled ? 'glass-header' : ''}`}
        style={scrolled ? undefined : { background: 'transparent', borderBottom: '1px solid transparent', boxShadow: 'none' }}
      >
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <BrandLogo />
          <div className="hidden md:flex items-center gap-8">
            {[['Features', '#features'], ['Listings', '#listings'], ['Reviews', '#reviews']].map(([n, h]) => (
              <a key={n} href={h} className="text-sm font-semibold transition-colors duration-200"
                style={{ color: scrolled ? 'hsl(var(--text-secondary))' : 'rgba(255,255,255,0.8)' }}
                onMouseEnter={e => e.target.style.color = '#1E3A2F'}
                onMouseLeave={e => e.target.style.color = scrolled ? 'hsl(var(--text-secondary))' : 'rgba(255,255,255,0.8)'}>
                {n}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login"
              className="h-10 px-5 flex items-center justify-center rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-95"
              style={{ background: 'linear-gradient(135deg,#1E3A2F,#059669)', boxShadow: '0 2px 16px rgba(30,58,47,0.4)' }}>
              Login
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1920&auto=format&fit=crop&q=85"
            alt="Luxury real estate"
            className="w-full h-full object-cover"
            style={{ transform: `scale(1.08) translateY(${scrollY * 0.25}px)`, transformOrigin: 'center top', transition: 'transform 0.05s linear' }}
            onError={e => { e.target.src = 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1920&auto=format&fit=crop&q=85'; }}
          />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(5,10,15,0.88) 0%, rgba(5,10,15,0.55) 60%, rgba(5,10,15,0.78) 100%)' }} />
          <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 15% 60%, rgba(30,58,47,0.22) 0%, transparent 50%)' }} />
          <div className="absolute inset-0" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.03) 1px,transparent 1px)',
            backgroundSize: '72px 72px',
          }} />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-16 flex flex-col lg:flex-row items-center gap-16">
          {/* Left: copy */}
          <div className="flex-1 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-8 glass-hero-badge" style={{ animation: 'fadeDown 0.8s ease both' }}>
              <SealCheck size={15} weight="fill" style={{ color: '#1E3A2F' }} />
              <span className="text-xs font-bold tracking-wide" style={{ color: '#1E3A2F' }}>Kenya's #1 Verified Property Platform</span>
            </div>

            <h1 className="font-heading font-black text-white mb-6 tracking-tight leading-[1.05]"
              style={{ fontSize: 'clamp(2.8rem, 6vw, 5.5rem)', animation: 'fadeUp 1s ease 0.1s both' }}>
              Find Your<br />
              <span style={{ color: '#1E3A2F' }}>Perfect Home</span><br />
              in Kenya
            </h1>

            <p className="text-lg mb-10 leading-relaxed max-w-xl"
              style={{ color: 'rgba(255,255,255,0.62)', animation: 'fadeUp 1s ease 0.25s both' }}>
              Verified listings. Digital leases. M-Pesa payments.<br />The complete real estate ecosystem for East Africa.
            </p>

            <div className="flex flex-wrap gap-4 justify-center lg:justify-start" style={{ animation: 'fadeUp 1s ease 0.4s both' }}>
              <a href="/get-started"
                className="h-14 px-8 rounded-2xl font-black text-white flex items-center gap-2 transition-all hover:opacity-90 active:scale-95"
                style={{ background: 'linear-gradient(135deg,#1E3A2F,#2D5B45)', boxShadow: '0 8px 32px rgba(30,58,47,0.5)', fontSize: '1rem' }}>
                Get Started Free <ArrowUpRight size={20} />
              </a>
              <a href="#listings"
                className="h-14 px-8 rounded-2xl font-bold flex items-center gap-2 transition-all glass-btn-outline"
                style={{ fontSize: '1rem' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                View Listings
              </a>
            </div>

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
                  <MagnifyingGlass size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#1E3A2F' }} />
                  <input className="w-full h-12 pl-10 pr-4 rounded-xl text-white placeholder-white/40 text-sm outline-none glass-input"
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
                        className="absolute top-full left-0 w-full mt-2 glass-dark border border-white/10 rounded-xl overflow-hidden z-50 shadow-2xl"
                      >
                        {loadingSuggestions ? (
                          <div className="p-4 text-center text-white/50 text-xs">Searching...</div>
                        ) : suggestions.length > 0 ? (
                          <div className="max-h-60 overflow-y-auto custom-scrollbar">
                            {suggestions.map(s => (
                              <div key={s.property_id}
                                className="px-4 py-3 hover:bg-white/10 cursor-pointer border-b border-white/5 last:border-0 transition-colors"
                                onClick={() => { setSearch(s.title); setShowSuggestions(false); }}>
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
                  <MapPin size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#1E3A2F' }} />
                  <input className="w-full h-12 pl-10 pr-4 rounded-xl text-white placeholder-white/40 text-sm outline-none glass-input"
                    placeholder="Nairobi, Westlands, Kilimani..."
                    value={location} onChange={e => setLocation(e.target.value)} />
                </div>

                <div className="flex flex-wrap gap-2">
                  {['Nairobi', 'Westlands', 'Kilimani', 'Lavington'].map(l => (
                    <button key={l} type="button" onClick={() => { setLocation(l); fetchProperties({ location: l }); }}
                      className="px-3 py-1 rounded-full text-xs font-bold transition-all glass-chip"
                      style={{ color: 'rgba(255,255,255,0.65)' }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = '#1E3A2F'; e.currentTarget.style.color = '#1E3A2F'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; e.currentTarget.style.color = 'rgba(255,255,255,0.65)'; }}>
                      {l}
                    </button>
                  ))}
                </div>

                <button type="submit" className="w-full h-12 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all active:scale-95"
                  style={{ background: 'linear-gradient(135deg,#1E3A2F,#2D5B45)', boxShadow: '0 4px 20px rgba(30,58,47,0.4)' }}>
                  Search Properties <ArrowRight size={16} />
                </button>
              </form>

              <div className="mt-4 flex flex-wrap gap-2">
                {CATS.map(c => (
                  <button key={c} onClick={() => doCat(c)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                    style={category === c
                      ? { background: '#1E3A2F', color: 'white' }
                      : { background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.1)' }}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-48 pointer-events-none"
          style={{ background: 'linear-gradient(to top, hsl(var(--background)), transparent)' }} />
      </section>
    </>
  );
}
