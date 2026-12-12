import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../../../components/ui/BrandLogo';
import { ThemeToggle } from '../../../../components/ui/ThemeToggle';
import { CurrencySwitcher } from '../../../../components/ui/CurrencySwitcher';
import { PropertyCard } from '../../../../components/ui/PropertyCard';
import { PropertyGridSkeleton } from '../../../../components/ui/SkeletonSuite';
import { SlidersHorizontal, MagnifyingGlass, MapPin, Buildings } from '@phosphor-icons/react';

const PROPERTY_TYPES = [
  { id: 'all', label: 'All Listings' },
  { id: 'rental', label: 'For Rent' },
  { id: 'bnb', label: 'Short Stay & BnB' },
  { id: 'sale', label: 'For Sale' },
  { id: 'apartment', label: 'Apartment' },
  { id: 'house', label: 'House / Villa' },
  { id: 'commercial', label: 'Commercial' }
];

export const PropertiesNav = React.memo(function PropertiesNav() {
  return (
    <nav className="sticky top-0 w-full z-[100] glass-header">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <BrandLogo />
        <div className="hidden md:flex items-center gap-8">
          <Link to="/" className="text-sm font-semibold text-text-secondary hover:text-primary transition-colors">Home</Link>
          <Link to="/properties" className="text-sm font-bold text-primary transition-colors">Stays & Listings</Link>
        </div>
        <div className="flex items-center gap-3">
          <CurrencySwitcher />
          <ThemeToggle />
          <Link to="/login"
            className="h-10 px-5 flex items-center justify-center rounded-xl text-sm font-bold bg-primary text-primary-foreground transition-all hover:bg-primary/90 active:scale-95 shadow-md shadow-primary/20">
            Login
          </Link>
        </div>
      </div>
    </nav>
  );
});

export const PropertyFilters = React.memo(function PropertyFilters({
  search, setSearch,
  location, setLocation,
  category, handleCategoryChange,
  minPrice, setMinPrice,
  maxPrice, setMaxPrice,
  roomType, setRoomType,
  occupancyType, setOccupancyType,
  doSearch
}) {
  return (
    <aside className="w-full lg:w-80 flex-shrink-0 font-sans">
      <div className="glass-card p-6 rounded-3xl sticky top-28 space-y-6 max-h-[85vh] overflow-y-auto border border-border">
        <h2 className="text-base font-heading font-black flex items-center gap-2 mb-2 text-text-primary">
          <SlidersHorizontal size={18} className="text-primary" />
          Filter Properties
        </h2>
        <form onSubmit={doSearch} className="space-y-5">
          {/* Property Type / Category */}
          <div>
            <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider mb-2.5 block">Property Type</label>
            <div className="flex flex-wrap gap-1.5">
              {PROPERTY_TYPES.map(c => {
                const isSelected = category === c.id || (category === '' && c.id === 'all');
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleCategoryChange(c.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-primary text-white shadow-md'
                        : 'bg-surface-alt hover:bg-surface text-text-secondary border border-border/60'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Keywords */}
          <div>
            <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider mb-2 block">Keywords / Amenities</label>
            <div className="relative">
              <MagnifyingGlass size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                className="w-full h-11 pl-10 pr-4 rounded-xl text-xs outline-none border border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary transition-all font-medium text-text-primary"
                placeholder="e.g. Borehole, Pool, Gym, Generator"
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider mb-2 block">Location / Neighborhood</label>
            <div className="relative">
              <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                className="w-full h-11 pl-10 pr-4 rounded-xl text-xs outline-none border border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary transition-all font-medium text-text-primary"
                placeholder="Kilimani, Westlands, Diani, Karen"
                value={location} onChange={e => setLocation(e.target.value)} />
            </div>
          </div>

          {/* Room Type */}
          <div>
            <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider mb-2 block">Bedrooms / Unit Layout</label>
            <select
              value={roomType} onChange={e => setRoomType(e.target.value)}
              className="w-full h-11 px-3 rounded-xl text-xs outline-none border border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary transition-all font-medium text-text-primary"
            >
              <option value="all">Any Layout</option>
              <option value="bedsitter">Bedsitter (B/S)</option>
              <option value="studio">Studio Apartment</option>
              <option value="1_bedroom">1 Bedroom</option>
              <option value="2_bedroom">2 Bedroom</option>
              <option value="3_bedroom">3 Bedroom</option>
              <option value="4_bedroom">4+ Bedroom Penthouse / Villa</option>
              <option value="commercial">Commercial Space</option>
            </select>
          </div>

          {/* Occupancy Status */}
          <div>
            <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider mb-2 block">Availability Status</label>
            <select
              value={occupancyType} onChange={e => setOccupancyType(e.target.value)}
              className="w-full h-11 px-3 rounded-xl text-xs outline-none border border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary transition-all font-medium text-text-primary"
            >
              <option value="all">All Listings</option>
              <option value="vacant">Vacant / Available Now</option>
              <option value="occupied">Occupied</option>
            </select>
          </div>

          {/* Price Range */}
          <div>
            <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider mb-2 block">Price Range (KES)</label>
            <div className="flex gap-2 items-center">
              <input
                type="number" placeholder="Min KES" value={minPrice} onChange={e => setMinPrice(e.target.value)}
                className="w-1/2 h-11 px-3 rounded-xl text-xs outline-none border border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary transition-all font-medium text-text-primary"
              />
              <span className="text-text-secondary text-xs font-bold">—</span>
              <input
                type="number" placeholder="Max KES" value={maxPrice} onChange={e => setMaxPrice(e.target.value)}
                className="w-1/2 h-11 px-3 rounded-xl text-xs outline-none border border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary transition-all font-medium text-text-primary"
              />
            </div>
          </div>

          <button type="submit" className="w-full h-12 mt-4 rounded-2xl font-black text-xs uppercase tracking-wider text-white bg-primary hover:bg-primary/90 transition-all active:scale-95 shadow-lg shadow-primary/20">
            Apply Filters
          </button>
        </form>
      </div>
    </aside>
  );
});

export const PropertyGrid = React.memo(function PropertyGrid({ properties, loading, onClearFilters, viewMode }) {
  if (loading) {
    return <PropertyGridSkeleton count={viewMode === 'split' ? 4 : 6} />;
  }
  if (properties.length === 0) {
    return (
      <div className="glass-card p-12 text-center rounded-3xl flex flex-col items-center border border-border">
        <Buildings size={54} className="text-border mb-4" />
        <h3 className="text-lg font-bold text-text-primary mb-2 font-heading">No properties matched your search</h3>
        <p className="text-text-secondary text-xs mb-6">Try broadening your search terms or clearing some filters.</p>
        <button onClick={onClearFilters} className="px-6 py-2.5 rounded-xl font-bold text-xs text-primary bg-primary/10 hover:bg-primary/20 transition-all border border-primary/20">
          Clear Filters
        </button>
      </div>
    );
  }

  const gridCols = viewMode === 'split' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2';

  return (
    <div className={`grid ${gridCols} gap-6`}>
      {properties.map(p => <PropertyCard key={p.property_id || p.id} property={p} />)}
    </div>
  );
});