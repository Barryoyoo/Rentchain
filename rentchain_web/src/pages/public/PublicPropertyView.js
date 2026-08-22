import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { publicAPI } from '../../services/api';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { toast } from 'sonner';
import {
  MapPin, Bed, Bathtub, Ruler, Buildings, ShieldCheck, Receipt,
  CalendarBlank,
} from '@phosphor-icons/react';

import InquiryModal from './property-view/components/InquiryModal';
import PropertyContactSidebar from './property-view/components/PropertyContactSidebar';

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(amount);

export default function PublicPropertyView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState(null);
  const [error, setError] = useState(null);
  const [showInquiry, setShowInquiry] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await publicAPI.getProperty(id);
        setProperty(res.data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load property details');
        toast.error('Property not found or unavailable');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mb-4" />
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
            The property you are looking for may have been removed or is no longer available.
          </p>
          <div className="flex gap-4">
            <Button onClick={() => navigate('/')} variant="outline" className="rounded-xl px-8">Back to Home</Button>
            <Button onClick={() => navigate('/login')} className="bg-primary text-white rounded-xl px-8">Sign In</Button>
          </div>
        </div>
        <PublicFooter />
      </>
    );
  }

  const vacantRooms = (property.rooms || []).filter(r => r.status === 'vacant');
  const prices    = vacantRooms.map(r => r.price || 0).filter(p => p > 0);
  const minPrice  = prices.length > 0 ? Math.min(...prices) : property.price;
  const maxPrice  = prices.length > 0 ? Math.max(...prices) : property.price;
  const unitTypes = [...new Set(vacantRooms.map(r => r.room_type).filter(Boolean))];

  return (
    <div className="min-h-screen bg-transparent relative pb-12 overflow-x-hidden">
      <div className="ambient-bg" />

      {showInquiry && <InquiryModal property={property} onClose={() => setShowInquiry(false)} />}

      {/* Nav */}
      <nav className="sticky top-0 z-50 glass-header border-b border-border/40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Button onClick={() => navigate('/login')}
              className="h-10 px-5 flex items-center justify-center rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-95 border-none"
              style={{ background: 'linear-gradient(135deg,#10B981,#059669)', boxShadow: '0 2px 16px rgba(30,58,47,0.4)' }}>
              Login
            </Button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 relative z-10">
        {/* Header row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-5xl font-heading font-black text-text-primary tracking-tight">{property.title}</h1>
            <p className="text-text-secondary mt-3 flex items-center gap-2 font-medium">
              <MapPin size={20} className="text-primary animate-pulse" /> {property.location}
            </p>
          </div>
          <div className="glass-panel p-5 rounded-2xl border border-primary/20 bg-primary/5 shadow-lg max-w-xs">
            <p className="text-[10px] text-text-secondary uppercase tracking-widest font-black mb-1 opacity-70">
              {(property.property_type === 'bnb' || property.listing_type === 'bnb' || property.property_type === 'short_term') ? 'Nightly Rate' : 'Starting From'}
            </p>
            <p className="text-3xl font-heading font-black text-primary">
              {formatCurrency(property.price)}
              <span className="text-xs font-normal text-text-secondary">
                {(property.property_type === 'bnb' || property.listing_type === 'bnb' || property.property_type === 'short_term') ? '/night' : '/mo'}
              </span>
            </p>
          </div>
        </div>

        {/* Hero image */}
        <div className="relative group overflow-hidden border border-border/40 shadow-2xl rounded-3xl h-[400px] md:h-[500px]">
          {property.images?.[0] ? (
            <>
              <img src={property.images[0]} alt={property.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
            </>
          ) : (
            <div className="w-full h-full bg-secondary/80 backdrop-blur-sm flex flex-col items-center justify-center text-text-secondary">
              <Buildings size={80} weight="duotone" className="opacity-20" />
              <span className="mt-4 font-black uppercase tracking-widest text-xs">No Image Available</span>
            </div>
          )}
          <div className="absolute top-6 left-6 flex flex-wrap gap-2">
            <span className="bg-primary/90 backdrop-blur-md text-white text-xs font-black px-4 py-1.5 rounded-full uppercase tracking-wider shadow-md">
              {property.property_type?.replace('_', ' ')}
            </span>
            {property.is_verified && (
              <span className="bg-emerald-500/90 backdrop-blur-md text-white text-xs font-black px-4 py-1.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-md">
                <ShieldCheck size={14} weight="fill" /> Verified
              </span>
            )}
          </div>
          <div className="absolute bottom-6 right-6">
            <button onClick={() => setShowInquiry(true)}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl font-black text-sm text-white shadow-xl backdrop-blur-md transition-all hover:scale-105 active:scale-95"
              style={{ background: 'linear-gradient(135deg,#10B981,#059669)', boxShadow: '0 4px 24px rgba(30,58,47,0.5)' }}>
              <CalendarBlank size={18} weight="bold" />
              Book a Viewing
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { icon: Buildings, label: 'Available Units', value: vacantRooms.length },
                { icon: Bed,       label: 'Unit Types',      value: unitTypes.length > 0 ? unitTypes.map(t => t.replace('_', ' ')).join(', ') : '—' },
                { icon: Receipt,   label: 'Rent Range',      value: formatCurrency(minPrice), sub: maxPrice > minPrice ? `to ${formatCurrency(maxPrice)}` : null },
                { icon: ShieldCheck, label: 'Type',          value: property.property_type?.replace('_', ' ') },
              ].map(({ icon: Icon, label, value, sub }, i) => (
                <div key={i} className="p-5 glass-panel rounded-2xl flex flex-col items-center justify-center text-center border border-border/40 hover:border-primary/40 transition-colors shadow-sm">
                  <Icon size={28} className="text-primary mb-2" weight="duotone" />
                  <span className="text-xs font-black text-text-primary truncate w-full text-center">{value}</span>
                  {sub && <span className="text-[9px] text-text-secondary font-bold">{sub}</span>}
                  <span className="text-[9px] text-text-secondary uppercase font-black tracking-widest mt-1">{label}</span>
                </div>
              ))}
            </div>

            {/* Description */}
            <section className="glass-panel p-6 rounded-3xl border border-border/40 shadow-sm space-y-4">
              <h3 className="text-lg font-heading font-black text-text-primary flex items-center gap-2">
                <div className="w-1.5 h-5 bg-primary rounded-full" />Description
              </h3>
              <p className="text-text-secondary leading-relaxed text-base italic">
                {property.description || 'Experience comfort and style in this well-appointed property managed by RentChain.'}
              </p>
            </section>

            {/* Amenities */}
            {property.amenities?.length > 0 && (
              <section className="glass-panel p-6 rounded-3xl border border-border/40 shadow-sm space-y-4">
                <h3 className="text-lg font-heading font-black text-text-primary flex items-center gap-2">
                  <div className="w-1.5 h-5 bg-primary rounded-full" />Amenities
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {property.amenities.map((item, i) => (
                    <div key={i} className="px-3.5 py-1.5 bg-secondary/60 backdrop-blur-sm rounded-xl text-xs font-black border border-border/40 flex items-center gap-1.5 text-text-primary hover:border-primary/30 transition-colors">
                      <ShieldCheck size={14} className="text-primary" weight="fill" />
                      {item.replace('_', ' ').toUpperCase()}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Available units */}
            {vacantRooms.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-lg font-heading font-black text-text-primary flex items-center gap-2">
                  <div className="w-1.5 h-5 bg-primary rounded-full" />Available Units
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {vacantRooms.map((room, i) => (
                    <div key={i} className="p-5 glass-panel rounded-2xl border border-border/40 hover:border-primary/30 hover:shadow-lg transition-all duration-300 group">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-black text-text-primary text-base">{room.room_name || room.room_number}</p>
                          <p className="text-[9px] text-text-secondary uppercase tracking-widest font-black opacity-60">#{room.room_number}</p>
                        </div>
                        <span className="bg-primary/10 text-primary text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                          {room.room_type?.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xl font-black text-primary mb-3">
                        {formatCurrency(room.price || 0)}<span className="text-xs font-normal text-text-secondary">/mo</span>
                      </p>
                      <div className="flex gap-4 text-[10px] text-text-secondary font-black tracking-wider uppercase mb-4">
                        {room.bedrooms  && <span className="flex items-center gap-1"><Bed size={14} className="text-primary" /> {room.bedrooms === 'bedsitter' ? 'B/S' : `${room.bedrooms} BR`}</span>}
                        {room.bathrooms && <span className="flex items-center gap-1"><Bathtub size={14} className="text-primary" /> {room.bathrooms} BA</span>}
                        {room.size_sqft && <span className="flex items-center gap-1"><Ruler size={14} className="text-primary" /> {parseFloat(room.size_sqft).toLocaleString()} sqft</span>}
                      </div>
                      <button onClick={() => setShowInquiry(true)}
                        className="w-full h-9 rounded-xl text-xs font-black text-primary border border-primary/30 bg-primary/5 hover:bg-primary hover:text-white transition-all group-hover:border-primary">
                        Inquire About This Unit
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Charges */}
            <Card className="rounded-3xl glass-panel shadow-sm border border-border/40 overflow-hidden bg-card/40">
              <CardContent className="p-6">
                <h3 className="text-lg font-heading font-black text-text-primary mb-4 flex items-center gap-2">
                  <Receipt size={22} className="text-primary" weight="duotone" />Monthly Charges Details
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2.5 border-b border-border/40">
                    <span className="font-bold text-text-secondary text-sm">Base Rent</span>
                    <span className="text-lg font-black text-primary">{formatCurrency(property.price)}</span>
                  </div>
                  {Object.entries(property.default_charges || {}).map(([key, val]) =>
                    val > 0 && (
                      <div key={key} className="flex justify-between items-center py-2.5 border-b border-border/20">
                        <span className="text-xs font-bold capitalize text-text-secondary">{key.replace('_', ' ')}</span>
                        <span className="font-black text-sm text-text-primary">{formatCurrency(val)}</span>
                      </div>
                    )
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <PropertyContactSidebar property={property} onInquire={() => setShowInquiry(true)} />
        </div>
      </div>
      <PublicFooter />
    </div>
  );
}
