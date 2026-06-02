import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { publicAPI } from '../../services/api';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import {
  MapPin, Bed, Bathtub, Ruler, Buildings, ShieldCheck, Receipt, Scroll, Phone, Envelope, User
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { PublicFooter } from '../../components/layout/PublicFooter';

const PublicPropertyView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProperty();
  }, [id]);

  const fetchProperty = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await publicAPI.getProperty(id);
      setProperty(res.data);
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err.response?.data?.detail || 'Failed to load property details');
      toast.error('Property not found or unavailable');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mb-4"></div>
        <p className="text-text-secondary font-medium animate-pulse">Loading property details...</p>
      </div>
    );
  }

  if (error || !property) {
    return (
      <>
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center">
          <Buildings size={80} className="text-muted-foreground opacity-20 mb-6" />
          <h2 className="text-3xl font-heading font-black text-text-primary mb-2">Property Not Found</h2>
          <p className="text-text-secondary max-w-md mb-8">
            The property you are looking for may have been removed or is no longer available for public viewing.
          </p>
          <div className="flex gap-4">
            <Button onClick={() => navigate('/')} variant="outline" className="rounded-xl px-8">
              Back to Home
            </Button>
            <Button onClick={() => navigate('/login')} className="bg-primary text-white rounded-xl px-8">
              Sign In
            </Button>
          </div>
        </div>
        <PublicFooter />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 glass-header border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Button variant="outline" onClick={() => navigate('/login')} className="hidden sm:flex">
              Sign In
            </Button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-heading font-black text-text-primary tracking-tight">{property.title}</h1>
            <p className="text-text-secondary mt-2 flex items-center gap-2">
              <MapPin size={20} className="text-primary" /> {property.location}
            </p>
          </div>
          <div className="bg-primary/5 p-4 rounded-2xl border border-primary/10">
            <p className="text-xs text-text-secondary uppercase tracking-widest font-bold mb-1">Monthly Rent</p>
            <p className="text-3xl font-heading font-black text-primary">{formatCurrency(property.price)}</p>
          </div>
        </div>

        {/* Hero Image */}
        <Card className="overflow-hidden border-none shadow-2xl rounded-3xl h-[400px] md:h-[500px]">
          {property.images?.[0] ? (
            <img src={property.images[0]} alt={property.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-secondary flex flex-col items-center justify-center text-text-secondary">
              <Buildings size={80} weight="duotone" className="opacity-20" />
              <span className="mt-4 font-medium uppercase tracking-widest">No Image Available</span>
            </div>
          )}
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Features Row — unit-level summary */}
            {(() => {
              const vacantRooms = (property.rooms || []).filter(r => r.status === 'vacant');
              const prices = vacantRooms.map(r => r.price || 0).filter(p => p > 0);
              const minPrice = prices.length > 0 ? Math.min(...prices) : property.price;
              const maxPrice = prices.length > 0 ? Math.max(...prices) : property.price;
              const types = [...new Set(vacantRooms.map(r => r.room_type).filter(Boolean))];
              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-6 bg-card rounded-2xl border border-border flex flex-col items-center text-center">
                    <Buildings size={32} className="text-primary mb-3" weight="duotone" />
                    <span className="text-xl font-bold">{vacantRooms.length}</span>
                    <span className="text-[10px] text-text-secondary uppercase font-bold tracking-widest mt-1">Available Units</span>
                  </div>
                  <div className="p-6 bg-card rounded-2xl border border-border flex flex-col items-center text-center">
                    <Bed size={32} className="text-primary mb-3" weight="duotone" />
                    <span className="text-sm font-bold capitalize text-center leading-tight">
                      {types.length > 0 ? types.map(t => t.replace('_', ' ')).join(', ') : '—'}
                    </span>
                    <span className="text-[10px] text-text-secondary uppercase font-bold tracking-widest mt-1">Unit Types</span>
                  </div>
                  <div className="p-6 bg-card rounded-2xl border border-border flex flex-col items-center text-center">
                    <Receipt size={32} className="text-primary mb-3" weight="duotone" />
                    <span className="text-sm font-bold">{formatCurrency(minPrice)}</span>
                    {maxPrice > minPrice && <span className="text-[10px] text-text-secondary">to {formatCurrency(maxPrice)}</span>}
                    <span className="text-[10px] text-text-secondary uppercase font-bold tracking-widest mt-1">Rent Range</span>
                  </div>
                  <div className="p-6 bg-card rounded-2xl border border-border flex flex-col items-center text-center">
                    <ShieldCheck size={32} className="text-primary mb-3" weight="duotone" />
                    <span className="text-xl font-bold capitalize">{property.property_type?.replace('_', ' ')}</span>
                    <span className="text-[10px] text-text-secondary uppercase font-bold tracking-widest mt-1">Type</span>
                  </div>
                </div>
              );
            })()}

            {/* Description */}
            <section>
              <h3 className="text-xl font-heading font-black text-text-primary mb-4 flex items-center gap-2">
                <div className="w-2 h-6 bg-primary rounded-full"></div>
                Description
              </h3>
              <p className="text-text-secondary leading-relaxed text-lg italic">
                {property.description || 'Experience comfort and style in this well-appointed property managed by RentChain.'}
              </p>
            </section>

            {/* Amenities */}
            {property.amenities?.length > 0 && (
              <section>
                <h3 className="text-xl font-heading font-black text-text-primary mb-4">Amenities</h3>
                <div className="flex flex-wrap gap-3">
                  {property.amenities.map((item, i) => (
                    <div key={i} className="px-4 py-2 bg-surface-alt rounded-xl text-sm font-bold border border-border flex items-center gap-2">
                      <ShieldCheck size={16} className="text-primary" weight="fill" />
                      {item.replace('_', ' ').toUpperCase()}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Available Units List */}
            {(property.rooms || []).length > 0 && (
              <section>
                <h3 className="text-xl font-heading font-black text-text-primary mb-4 flex items-center gap-2">
                  <div className="w-2 h-6 bg-primary rounded-full"></div>
                  Available Units
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(property.rooms || []).filter(r => r.status === 'vacant').map((room, i) => (
                    <div key={i} className="p-5 bg-card rounded-2xl border border-border hover:border-primary/40 transition-colors">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-black text-text-primary text-base">{room.room_name || room.room_number}</p>
                          <p className="text-[10px] text-text-secondary uppercase tracking-widest font-bold opacity-60">#{room.room_number}</p>
                        </div>
                        <span className="bg-primary/10 text-primary text-xs font-black px-3 py-1 rounded-full capitalize">
                          {room.room_type?.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xl font-black text-primary mb-3">{formatCurrency(room.price || 0)}<span className="text-xs font-normal text-text-secondary">/mo</span></p>
                      <div className="flex gap-4 text-xs text-text-secondary font-bold">
                        {room.bedrooms && <span className="flex items-center gap-1"><Bed size={14} className="text-primary" /> {room.bedrooms === 'bedsitter' ? 'B/S' : `${room.bedrooms} BR`}</span>}
                        {room.bathrooms && <span className="flex items-center gap-1"><Bathtub size={14} className="text-primary" /> {room.bathrooms} BA</span>}
                        {room.size_sqft && <span className="flex items-center gap-1"><Ruler size={14} className="text-primary" /> {parseFloat(room.size_sqft).toLocaleString()} sqft</span>}
                      </div>
                    </div>
                  ))}
                  {(property.rooms || []).filter(r => r.status === 'vacant').length === 0 && (
                    <p className="col-span-full text-center text-text-secondary italic py-8">No units currently available. Check back soon.</p>
                  )}
                </div>
              </section>
            )}

            {/* Charges */}
            <Card className="rounded-3xl border-border bg-card shadow-lg">
              <CardContent className="p-8">
                <h3 className="text-xl font-heading font-black text-text-primary mb-6 flex items-center gap-2">
                  <Receipt size={24} className="text-primary" weight="duotone" />
                  Monthly Charges Details
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-3 border-b border-border">
                    <span className="font-bold text-text-secondary">Base Rent</span>
                    <span className="text-xl font-black text-primary">{formatCurrency(property.price)}</span>
                  </div>
                  {Object.entries(property.default_charges || {}).map(([key, val]) => (
                    val > 0 && (
                      <div key={key} className="flex justify-between items-center py-3 border-b border-border/50">
                        <span className="text-sm font-medium capitalize text-text-secondary">{key.replace('_', ' ')}</span>
                        <span className="font-bold">{formatCurrency(val)}</span>
                      </div>
                    )
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Contact Details (Sidebar) */}
          <div className="space-y-6">
            <Card className="sticky top-28 rounded-3xl border-primary/20 bg-primary/5 shadow-xl">
              <CardContent className="p-8">
                <h3 className="text-xl font-heading font-black text-text-primary mb-6 flex items-center gap-2">
                  <User size={24} className="text-primary" weight="duotone" />
                  Contact Details
                </h3>
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-white">
                      <User size={24} weight="fill" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-widest font-black text-text-secondary opacity-60">Listed By</p>
                      <p className="text-lg font-bold">{property.agent_name || 'RentChain Agent'}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {property.agent_phone && (
                      <a href={`tel:${property.agent_phone}`} className="flex items-center gap-3 p-4 bg-background rounded-2xl border border-border hover:border-primary transition-colors group">
                        <Phone size={20} className="text-primary group-hover:scale-110 transition-transform" weight="fill" />
                        <span className="font-bold">{property.agent_phone}</span>
                      </a>
                    )}
                    {property.agent_email && (
                      <a href={`mailto:${property.agent_email}`} className="flex items-center gap-3 p-4 bg-background rounded-2xl border border-border hover:border-primary transition-colors group">
                        <Envelope size={20} className="text-primary group-hover:scale-110 transition-transform" weight="fill" />
                        <span className="font-bold truncate">{property.agent_email}</span>
                      </a>
                    )}
                    {!property.agent_phone && !property.agent_email && (
                      <p className="text-sm text-text-secondary italic text-center py-4">Contact info not available.</p>
                    )}
                  </div>

                  <Button className="w-full h-12 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold text-lg shadow-lg" onClick={() => toast.success('Booking feature coming soon!')}>
                    Inquire Now
                  </Button>

                  <p className="text-[10px] text-center text-text-secondary italic mt-4">
                    Please mention {import.meta.env.VITE_SITE_NAME || 'RentChain'} {import.meta.env.VITE_SITE_LOCALE || 'Kenya'} when contacting.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <PublicFooter />
    </div>
  );
};

export default PublicPropertyView;
