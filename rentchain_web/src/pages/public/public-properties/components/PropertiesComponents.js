import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../../../components/ui/BrandLogo';
import { ThemeToggle } from '../../../../components/ui/ThemeToggle';
import { MagnifyingGlass, MapPin, SlidersHorizontal, Buildings } from '@phosphor-icons/react';
import { PropertyCard } from '../../../../components/ui/PropertyCard';

const CATS = ['all', 'apartment', 'house', 'studio', 'commercial'];

export function PropertiesNav() {
  return (
    <nav className="sticky top-0 w-full z-[100] glass-header">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <BrandLogo />
        <div className="hidden md:flex items-center gap-8">
          <Link to="/" className="text-sm font-semibold text-text-secondary hover:text-primary transition-colors">Home</Link>
          <Link to="/properties" className="text-sm font-bold text-primary transition-colors">Listings</Link>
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
  );
}

export function PropertyFilters({ search, setSearch, location, setLocation, category, doSearch, handleCategoryChange }) {
  return (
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
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2 block">Location</label>
            <div className="relative">
              <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                className="w-full h-11 pl-9 pr-4 rounded-xl text-sm outline-none border border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                placeholder="e.g. Westlands, Kilimani"
                value={location} onChange={e => setLocation(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2 block">Property Type</label>
            <div className="flex flex-wrap gap-2">
              {CATS.map(c => (
                <button key={c} type="button" onClick={() => handleCategoryChange(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                    category === c ? 'bg-primary text-white shadow-md' : 'bg-secondary text-text-secondary hover:bg-border'
                  }`}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" className="w-full h-11 mt-4 rounded-xl font-bold text-sm text-white bg-primary hover:bg-primary/90 transition-all active:scale-95 shadow-lg shadow-primary/20">
            Apply Filters
          </button>
        </form>
      </div>
    </aside>
  );
}

export function PropertyGrid({ properties, loading, onClearFilters }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }
  if (properties.length === 0) {
    return (
      <div className="glass-card p-12 text-center rounded-2xl flex flex-col items-center">
        <Buildings size={64} className="text-border mb-4" />
        <h3 className="text-xl font-bold text-text-primary mb-2">No properties matched your search</h3>
        <p className="text-text-secondary mb-6">Try broadening your search terms or clearing some filters.</p>
        <button onClick={onClearFilters} className="px-6 py-2 rounded-xl font-bold text-sm text-primary bg-primary/10 hover:bg-primary/20 transition-all">
          Clear Filters
        </button>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {properties.map(p => <PropertyCard key={p.property_id} property={p} />)}
    </div>
  );
}