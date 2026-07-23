import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { publicAPI } from '../../services/api';
import { PropertyCard } from '../../components/ui/PropertyCard';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { toast } from 'sonner';
import { MagnifyingGlass, MapPin, SlidersHorizontal, Buildings } from '@phosphor-icons/react';

export default function PublicProperties() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter states based on URL params
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [category, setCategory] = useState(searchParams.get('type') || 'all');

  const CATS = ['all', 'apartment', 'house', 'studio', 'commercial'];

  useEffect(() => {
    fetchProperties();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const params = {};
      if (searchParams.get('q')) params.search = searchParams.get('q');
      if (searchParams.get('location')) params.location = searchParams.get('location');
      if (searchParams.get('type') && searchParams.get('type') !== 'all') {
        params.type = searchParams.get('type');
      }
      
      const r = await publicAPI.getProperties(params);
      setProperties(r.data);
    } catch (err) {
      toast.error('Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  const doSearch = (e) => {
    if (e) e.preventDefault();
    const params = {};
    if (search) params.q = search;
    if (location) params.location = location;
    if (category && category !== 'all') params.type = category;
    setSearchParams(params);
  };

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    const params = Object.fromEntries(searchParams.entries());
    if (cat === 'all') delete params.type;
    else params.type = cat;
    setSearchParams(params);
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      {/* ══ NAV ══ */}
      <nav className="sticky top-0 w-full z-[100] glass-header">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <BrandLogo />
          <div className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-sm font-semibold text-text-secondary hover:text-primary transition-colors">
              Home
            </Link>
            <Link to="/properties" className="text-sm font-bold text-primary transition-colors">
              Listings
            </Link>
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col lg:flex-row gap-8 relative">
        {/* Sidebar Filters */}
        <aside className="w-full lg:w-80 flex-shrink-0">
          <div className="glass-card p-6 rounded-2xl sticky top-28">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-6">
              <SlidersHorizontal size={20} className="text-primary" />
              Search Filters
            </h2>
            <form onSubmit={doSearch} className="space-y-5">
              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2 block">Keywords</label>
                <div className="relative">
                  <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    className="w-full h-11 pl-9 pr-4 rounded-xl text-sm outline-none border border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                    placeholder="Search by name, features..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
              </div>
              
              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2 block">Location</label>
                <div className="relative">
                  <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    className="w-full h-11 pl-9 pr-4 rounded-xl text-sm outline-none border border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                    placeholder="e.g. Westlands, Kilimani"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2 block">Property Type</label>
                <div className="flex flex-wrap gap-2">
                  {CATS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => handleCategoryChange(c)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                        category === c 
                          ? 'bg-primary text-white shadow-md' 
                          : 'bg-secondary text-text-secondary hover:bg-border'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 mt-4 rounded-xl font-bold text-sm text-white bg-primary hover:bg-primary/90 transition-all active:scale-95 shadow-lg shadow-primary/20"
              >
                Apply Filters
              </button>
            </form>
          </div>
        </aside>

        {/* Results Grid */}
        <section className="flex-1">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-2xl font-heading font-black text-text-primary">
              {loading ? 'Searching...' : `${properties.length} Properties Found`}
            </h1>
          </div>

          {loading ? (
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
          ) : properties.length === 0 ? (
            <div className="glass-card p-12 text-center rounded-2xl flex flex-col items-center">
              <Buildings size={64} className="text-border mb-4" />
              <h3 className="text-xl font-bold text-text-primary mb-2">No properties matched your search</h3>
              <p className="text-text-secondary mb-6">Try broadening your search terms or clearing some filters.</p>
              <button 
                onClick={() => { setSearch(''); setLocation(''); handleCategoryChange('all'); }}
                className="px-6 py-2 rounded-xl font-bold text-sm text-primary bg-primary/10 hover:bg-primary/20 transition-all"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {properties.map(p => (
                <PropertyCard key={p.property_id} property={p} />
              ))}
            </div>
          )}
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
