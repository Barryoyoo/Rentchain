import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { publicAPI } from '../../services/api';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { toast } from 'sonner';

import HeroSection       from './home/sections/HeroSection';
import StatsSection      from './home/sections/StatsSection';
import FeaturesSection   from './home/sections/FeaturesSection';
import ListingsSection   from './home/sections/ListingsSection';
import TestimonialsSection from './home/sections/TestimonialsSection';
import CtaSection        from './home/sections/CtaSection';

export default function Home() {
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('All');
  const [scrolled, setScrolled] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  useEffect(() => {
    fetchProperties();
    const fn = () => { setScrolled(window.scrollY > 60); setScrollY(window.scrollY); };
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  useEffect(() => {
    if (!search || search.length < 2) { setSuggestions([]); return; }
    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const r = await publicAPI.getProperties({ search });
        setSuggestions(r.data.slice(0, 5));
      } catch { /* ignore */ }
      finally { setLoadingSuggestions(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchProperties = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      const r = await publicAPI.getProperties(params);
      setProperties(r.data);
    } catch { toast.error('Failed to load listings'); }
    finally { setLoading(false); }
  }, []);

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
      <HeroSection
        scrolled={scrolled} scrollY={scrollY}
        search={search} setSearch={setSearch}
        location={location} setLocation={setLocation}
        category={category} setCategory={setCategory}
        suggestions={suggestions} showSuggestions={showSuggestions}
        setShowSuggestions={setShowSuggestions}
        loadingSuggestions={loadingSuggestions}
        doSearch={doSearch} doCat={doCat}
        fetchProperties={fetchProperties}
      />
      <StatsSection />
      <FeaturesSection />
      <ListingsSection
        properties={properties} loading={loading}
        category={category} doCat={doCat}
      />
      <TestimonialsSection />
      <CtaSection />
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
