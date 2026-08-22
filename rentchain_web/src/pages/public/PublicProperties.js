import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { publicAPI } from '../../services/api';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { toast } from 'sonner';
import { PropertiesNav, PropertyFilters, PropertyGrid } from './public-properties/components/PropertiesComponents';

export default function PublicProperties() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [category, setCategory] = useState(searchParams.get('type') || 'all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [roomType, setRoomType] = useState('all');
  const [occupancyType, setOccupancyType] = useState('all');

  useEffect(() => { fetchProperties(); }, [searchParams]);

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const params = {};
      if (searchParams.get('q')) params.search = searchParams.get('q');
      if (searchParams.get('location')) params.location = searchParams.get('location');
      if (searchParams.get('type') && searchParams.get('type') !== 'all') params.type = searchParams.get('type');
      const r = await publicAPI.getProperties(params);
      setProperties(r.data);
    } catch { toast.error('Failed to load listings'); }
    finally { setLoading(false); }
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

    // 3. Room Type check (checks vacant rooms list)
    if (roomType !== 'all') {
      const hasRoomType = (p.rooms || []).some(
        (r) => String(r.room_type || '').toLowerCase() === roomType.toLowerCase() ||
               String(r.bedrooms || '').toLowerCase() === roomType.toLowerCase()
      );
      if (!hasRoomType) return false;
    }

    // 4. Availability / Occupancy Status check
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

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <PropertiesNav />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col lg:flex-row gap-8 relative">
        <PropertyFilters
          search={search} setSearch={setSearch}
          location={location} setLocation={setLocation}
          category={category} handleCategoryChange={handleCategoryChange}
          minPrice={minPrice} setMinPrice={setMinPrice}
          maxPrice={maxPrice} setMaxPrice={setMaxPrice}
          roomType={roomType} setRoomType={setRoomType}
          occupancyType={occupancyType} setOccupancyType={setOccupancyType}
          doSearch={doSearch}
        />
        <section className="flex-1">
          <div className="mb-6">
            <h1 className="text-2xl font-heading font-black text-text-primary">
              {loading ? 'Searching...' : `${filteredProperties.length} Properties Found`}
            </h1>
          </div>
          <PropertyGrid
            properties={filteredProperties} loading={loading}
            onClearFilters={clearAllFilters}
          />
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}