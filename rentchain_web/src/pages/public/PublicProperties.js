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
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [category, setCategory] = useState(searchParams.get('type') || 'all');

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

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <PropertiesNav />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col lg:flex-row gap-8 relative">
        <PropertyFilters
          search={search} setSearch={setSearch}
          location={location} setLocation={setLocation}
          category={category}
          doSearch={doSearch}
          handleCategoryChange={handleCategoryChange}
        />
        <section className="flex-1">
          <div className="mb-6">
            <h1 className="text-2xl font-heading font-black text-text-primary">
              {loading ? 'Searching...' : `${properties.length} Properties Found`}
            </h1>
          </div>
          <PropertyGrid
            properties={properties} loading={loading}
            onClearFilters={() => { setSearch(''); setLocation(''); handleCategoryChange('all'); }}
          />
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}