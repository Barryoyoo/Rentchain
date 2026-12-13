import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { publicAPI } from '../../services/api';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { toast } from 'sonner';
import { PropertiesNav, PropertyFilters, PropertyGrid } from './public-properties/components/PropertiesComponents';
import { PropertyMapView } from '../../components/ui/PropertyMapView';
import { PropertyComparisonModal, FloatingComparisonBar } from '../../components/ui/PropertyComparisonModal';
import { ScamPreventionBanner } from '../../components/ui/LandRegistryShieldBadge';
import { SquaresFour, Columns, MapTrifold, SlidersHorizontal } from '@phosphor-icons/react';

export default function PublicProperties() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'split' | 'map'
  const [showFilters, setShowFilters] = useState(false);

  // Filter States
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [category, setCategory] = useState(searchParams.get('type') || 'all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [roomType, setRoomType] = useState('all');
  const [occupancyType, setOccupancyType] = useState('all');
  const page = parseInt(searchParams.get('page')) || 1;

  // Debounce Effect for search inputs (prevents API spam)
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProperties();
    }, 400); // 400ms debounce
    return () => clearTimeout(timer);
  }, [searchParams, page]); // Re-run when URL params change

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 20 };
      if (searchParams.get('q')) params.search = searchParams.get('q');
      if (searchParams.get('location')) params.location = searchParams.get('location');
      if (searchParams.get('type') && searchParams.get('type') !== 'all') params.type = searchParams.get('type');
      
      const r = await publicAPI.getProperties(params);
      
      // Handle both the old array response and the new paginated object response
      if (r.data && Array.isArray(r.data.data)) {
        setProperties(r.data.data);
        setPagination(r.data.pagination);
      } else {
        setProperties(r.data || []);
      }
    } catch { 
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

  // Client-side advanced filter logic matching large booking apps
  const filteredProperties = properties.filter((p) => {
    // 1. Min Price check
    if (minPrice && parseFloat(p.price || 0) < parseFloat(minPrice)) return false;
    // 2. Max Price check
    if (maxPrice && parseFloat(p.price || 0) > parseFloat(maxPrice)) return false;

    // 3. Property Type / Listing Type check
    if (category && category !== 'all') {
      const pType = String(p.property_type || '').toLowerCase();
      const lType = String(p.listing_type || '').toLowerCase();
      const cat = category.toLowerCase();
      
      if (cat === 'rental' && !(pType === 'rental' || lType === 'rental' || lType === 'monthly' || (!pType.includes('bnb') && lType !== 'sale'))) {
        return false;
      }
      if (cat === 'bnb' && !(pType === 'bnb' || lType === 'bnb' || pType === 'short_term' || lType === 'nightly')) {
        return false;
      }
      if (cat === 'sale' && !(pType === 'sale' || lType === 'sale' || lType === 'for_sale')) {
        return false;
      }
      if (cat === 'commercial' && !pType.includes('commercial')) {
        return false;
      }
    }

    // 4. Room Type check (checks vacant rooms list)
    if (roomType !== 'all') {
      const hasRoomType = (p.rooms || []).some(
        (r) => String(r.room_type || '').toLowerCase() === roomType.toLowerCase() ||
               String(r.bedrooms || '').toLowerCase() === roomType.toLowerCase()
      );
      if (!hasRoomType) return false;
    }

    // 5. Availability / Occupancy Status check
    if (occupancyType !== 'all') {
      const hasOccupancyMatch = (p.rooms || []).some(
        (r) => String(r.status || '').toLowerCase() === occupancyType.toLowerCase()
      );
      if (!hasOccupancyMatch) return false;
    }

    return true;
  });

  const clearAllFilters = () => {
    setSearch('');
    setLocation('');
    handleCategoryChange('all');
    setMinPrice('');
    setMaxPrice('');
    setRoomType('all');
    setOccupancyType('all');
  };

  const activeFilterCount = [
    search.trim() !== '',
    location.trim() !== '',
    category !== 'all' && category !== '',
    minPrice !== '',
    maxPrice !== '',
    roomType !== 'all',
    occupancyType !== 'all'
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <PropertiesNav />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col lg:flex-row gap-8 relative">
        {showFilters && (
          <PropertyFilters
            search={search} setSearch={setSearch}
            location={location} setLocation={setLocation}
            category={category} handleCategoryChange={handleCategoryChange}
            minPrice={minPrice} setMinPrice={setMinPrice}
            maxPrice={maxPrice} setMaxPrice={setMaxPrice}
            roomType={roomType} setRoomType={setRoomType}
            occupancyType={occupancyType} setOccupancyType={setOccupancyType}
            doSearch={(e) => {
              doSearch(e);
              if (window.innerWidth < 1024) setShowFilters(false);
            }}
          />
        )}

        <section className="flex-1">
          {/* Anti-Fraud & Scam Prevention Banner */}
          <ScamPreventionBanner className="mb-6" />

          {/* Top Bar: Results Count, Filter Toggle & View Mode Toggle */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-border">
            <div>
              <h1 className="text-xl font-heading font-black text-text-primary">
                {loading ? 'Searching...' : `${filteredProperties.length} Properties Available`}
              </h1>
              <p className="text-xs text-text-secondary mt-0.5">Verified homes, apartments & short-term stays</p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all ${
                  showFilters || activeFilterCount > 0
                    ? 'bg-primary text-white border-primary shadow-md'
                    : 'bg-surface-alt text-text-primary border-border hover:bg-surface'
                }`}
              >
                <SlidersHorizontal size={15} />
                <span>{showFilters ? 'Hide Filters' : 'Filters'}</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-white/20 text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {/* View Mode Toggle */}
              <div className="flex items-center gap-1 p-1 rounded-2xl bg-surface-alt border border-border">
              <button
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  viewMode === 'grid'
                    ? 'bg-primary text-white shadow-md'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
                title="Grid View"
              >
                <SquaresFour size={15} weight="bold" />
                <span className="hidden sm:inline">Grid</span>
              </button>

              <button
                onClick={() => setViewMode('split')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  viewMode === 'split'
                    ? 'bg-primary text-white shadow-md'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
                title="Split Map View"
              >
                <Columns size={15} weight="bold" />
                <span className="hidden sm:inline">Split Map</span>
              </button>

              <button
                onClick={() => setViewMode('map')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  viewMode === 'map'
                    ? 'bg-primary text-white shadow-md'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
                title="Map Only View"
              >
                <MapTrifold size={15} weight="bold" />
                <span className="hidden sm:inline">Map</span>
              </button>
              </div>
            </div>
          </div>

          {/* View Mode Rendering */}
          {viewMode === 'grid' && (
            <>
              <PropertyGrid
                properties={filteredProperties}
                loading={loading}
                onClearFilters={clearAllFilters}
                viewMode="grid"
              />
              {/* Pagination Controls */}
              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 mt-8 pt-6 border-t border-border">
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => {
                      const params = Object.fromEntries(searchParams.entries());
                      params.page = pagination.page - 1;
                      setSearchParams(params);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-surface-alt border border-border disabled:opacity-50 hover:bg-surface transition-all"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-bold text-text-secondary">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => {
                      const params = Object.fromEntries(searchParams.entries());
                      params.page = pagination.page + 1;
                      setSearchParams(params);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-surface-alt border border-border disabled:opacity-50 hover:bg-surface transition-all"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}

          {viewMode === 'split' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              <div className="max-h-[750px] overflow-y-auto pr-2 custom-scrollbar">
                <PropertyGrid
                  properties={filteredProperties}
                  loading={loading}
                  onClearFilters={clearAllFilters}
                  viewMode="split"
                />
              </div>
              <div className="h-[500px] xl:h-[750px] sticky top-28">
                <PropertyMapView properties={filteredProperties} />
              </div>
            </div>
          )}

          {viewMode === 'map' && (
            <div className="h-[650px] w-full">
              <PropertyMapView properties={filteredProperties} />
            </div>
          )}
        </section>
      </main>

      {/* Property Comparison Components */}
      <FloatingComparisonBar />
      <PropertyComparisonModal />

      <PublicFooter />
    </div>
  );
}