import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { publicAPI } from '../../services/api';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { CurrencySwitcher } from '../../components/ui/CurrencySwitcher';
import { useCurrency } from '../../contexts/CurrencyContext';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { PropertyComparisonModal, FloatingComparisonBar } from '../../components/ui/PropertyComparisonModal';
import { toast } from 'sonner';
import {
  MapPin, Bed, Bathtub, Ruler, Buildings, ShieldCheck, Receipt,
  CalendarBlank,
  Compass
} from '@phosphor-icons/react';

import InquiryModal from './property-view/components/InquiryModal';
import PropertyContactSidebar from './property-view/components/PropertyContactSidebar';
import { LandRegistryShieldBadge, ScamPreventionBanner } from '../../components/ui/LandRegistryShieldBadge';
import { PropertyDetailSkeleton } from '../../components/ui/SkeletonSuite';

export default function PublicPropertyView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { formatPrice } = useCurrency();
  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState(null);
  const [error, setError] = useState(null);
  const [showInquiry, setShowInquiry] = useState(false);
  const [activeTab, setActiveTab] = useState('photos'); // 'photos' | '360'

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
    return <PropertyDetailSkeleton />;
  }

  if (error || !property) {
    return (
      <>
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center font-sans">
          <Buildings size={80} className="text-muted-foreground opacity-20 mb-6" />
          <h2 className="text-2xl font-heading font-black text-text-primary mb-2">Property Not Found</h2>
          <p className="text-text-secondary text-sm max-w-md mb-8">
            The property you are looking for may have been removed or is no longer available.
          </p>
          <div className="flex gap-4">
            <Button onClick={() => navigate('/')} variant="outline" className="rounded-xl px-6">Back to Home</Button>
            <Button onClick={() => navigate('/properties')} className="bg-primary text-white rounded-xl px-6">Browse Listings</Button>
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
  const videoTourUrl = property.video_url || property.video || property.tour_url;

  return (
    <div className="min-h-screen bg-background relative pb-12 overflow-x-hidden font-sans text-foreground">
      {showInquiry && <InquiryModal property={property} onClose={() => setShowInquiry(false)} />}

      {/* Nav */}
      <nav className="sticky top-0 z-50 glass-header border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <CurrencySwitcher />
            <ThemeToggle />
            <Button 
              onClick={() => navigate('/login')}
              className="h-10 px-5 flex items-center justify-center rounded-xl text-sm font-bold bg-primary text-white hover:bg-primary/90 transition-all active:scale-95 shadow-md shadow-primary/20"
            >
              Login
            </Button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 relative z-10">
        {/* Header row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-4xl font-heading font-black text-text-primary tracking-tight">{property.title}</h1>
            <p className="text-text-secondary mt-2 flex items-center gap-2 font-medium text-xs">
              <MapPin size={16} className="text-primary" /> {property.location}
            </p>
          </div>
          <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5 shadow-lg max-w-xs glass-card">
            <p className="text-[10px] text-text-secondary uppercase tracking-widest font-black mb-0.5">
              {(property.property_type === 'bnb' || property.listing_type === 'bnb' || property.property_type === 'short_term') ? 'Nightly Rate' : 'Starting From'}
            </p>
            <p className="text-2xl font-heading font-black text-primary">
              {formatPrice(property.price)}
              <span className="text-xs font-normal text-text-secondary ml-1">
                {(property.property_type === 'bnb' || property.listing_type === 'bnb' || property.property_type === 'short_term') ? '/night' : '/mo'}
              </span>
            </p>
          </div>
        </div>

        {/* Hero image / 360 Tour View */}
        <div className="relative group overflow-hidden border border-border rounded-3xl h-[380px] md:h-[480px] bg-black">
          {activeTab === '360' && videoTourUrl ? (
            <div className="w-full h-full relative flex items-center justify-center">
              <video 
                src={videoTourUrl} 
                className="w-full h-full object-cover" 
                controls 
                autoPlay 
                loop 
                muted 
                playsInline 
              />
            </div>
          ) : property.images?.[0] ? (
            <>
              <img src={property.images[0]} alt={property.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
            </>
          ) : (
            <div className="w-full h-full bg-secondary flex flex-col items-center justify-center text-text-secondary">
              <Buildings size={80} weight="duotone" className="opacity-20" />
              <span className="mt-4 font-black uppercase tracking-widest text-xs">No Image Available</span>
            </div>
          )}

          {/* Top Badges */}
          <div className="absolute top-6 left-6 flex flex-wrap gap-2 z-10">
            <span className="bg-primary/90 backdrop-blur-md text-white text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-wider shadow-md">
              {property.property_type?.replace('_', ' ')}
            </span>
            {property.is_verified && (
              <span className="bg-emerald-600/90 backdrop-blur-md text-white text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-md">
                <ShieldCheck size={14} weight="fill" /> Verified Space
              </span>
            )}
          </div>

          {/* 360 Tour Toggle Pill */}
          {videoTourUrl && (
            <div className="absolute top-6 right-6 z-10">
              <button
                onClick={() => setActiveTab(activeTab === 'photos' ? '360' : 'photos')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold backdrop-blur-md border transition-all ${
                  activeTab === '360'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-black/70 hover:bg-black/90 text-white border-white/20'
                }`}
              >
                <Compass size={14} />
                <span>{activeTab === '360' ? 'View Photos' : '360° Video Tour'}</span>
              </button>
            </div>
          )}

          {/* Bottom Right CTA */}
          <div className="absolute bottom-6 right-6 z-10">
            <button 
              onClick={() => setShowInquiry(true)}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-xs text-white bg-primary hover:bg-primary/90 shadow-xl transition-all hover:scale-105 active:scale-95 border border-[#2D5A47]"
            >
              <CalendarBlank size={16} weight="bold" />
              {property.property_type === 'bnb' ? 'Book Stay' : 'Schedule Viewing'}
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
                { icon: Receipt,   label: 'Rent Range',      value: formatPrice(minPrice), sub: maxPrice > minPrice ? `to ${formatPrice(maxPrice)}` : null },
                { icon: ShieldCheck, label: 'Listing Type',  value: property.property_type?.replace('_', ' ') },
              ].map(({ icon: Icon, label, value, sub }, i) => (
                <div key={i} className="p-4 rounded-2xl flex flex-col items-center justify-center text-center border border-border bg-card shadow-sm">
                  <Icon size={24} className="text-primary mb-1.5" weight="duotone" />
                  <span className="text-xs font-bold text-text-primary truncate w-full text-center">{value}</span>
                  {sub && <span className="text-[9px] text-text-secondary font-bold">{sub}</span>}
                  <span className="text-[9px] text-text-secondary uppercase font-bold tracking-wider mt-0.5">{label}</span>
                </div>
              ))}
            </div>

            {/* Description */}
            <section className="p-6 rounded-3xl border border-border shadow-sm space-y-3 bg-card">
              <h3 className="text-base font-heading font-black text-text-primary flex items-center gap-2">
                <div className="w-1.5 h-4 bg-primary rounded-full" />Description
              </h3>
              <p className="text-text-secondary leading-relaxed text-sm">
                {property.description || 'Experience comfort and style in this verified property managed by RentChain Kenya.'}
              </p>
            </section>

            {/* Scam Prevention Alert Banner */}
            <ScamPreventionBanner />

            {/* Ministry of Lands Verification & Anti-Subletting Shield */}
            <LandRegistryShieldBadge lrNumber={property.title_deed_number || 'NAIROBI/BLOCK 118/420'} />

            {/* Amenities */}
            {property.amenities?.length > 0 && (
              <section className="p-6 rounded-3xl border border-border shadow-sm space-y-4 bg-card">
                <h3 className="text-base font-heading font-black text-text-primary flex items-center gap-2">
                  <div className="w-1.5 h-4 bg-primary rounded-full" />Features & Amenities
                </h3>
                <div className="flex flex-wrap gap-2">
                  {property.amenities.map((item, i) => (
                    <div key={i} className="px-3.5 py-1.5 bg-surface-alt rounded-xl text-xs font-bold border border-border flex items-center gap-1.5 text-text-primary">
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
                <h3 className="text-base font-heading font-black text-text-primary flex items-center gap-2">
                  <div className="w-1.5 h-4 bg-primary rounded-full" />Available Units ({vacantRooms.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {vacantRooms.map((room, i) => (
                    <div key={i} className="p-5 rounded-2xl border border-border hover:border-primary/40 bg-card shadow-sm transition-all duration-300">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-bold text-text-primary text-sm">{room.room_name || `Unit ${room.room_number}`}</p>
                          <p className="text-[9px] text-text-secondary uppercase tracking-wider font-bold">#{room.room_number}</p>
                        </div>
                        <span className="bg-primary/10 text-primary text-[10px] font-bold px-2.5 py-0.5 rounded-md uppercase">
                          {room.room_type?.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-lg font-bold text-primary mb-2">
                        {formatPrice(room.price || 0)}<span className="text-xs font-normal text-text-secondary">/mo</span>
                      </p>
                      <div className="flex gap-3 text-[10px] text-text-secondary font-bold tracking-wider uppercase mb-3">
                        {room.bedrooms  && <span className="flex items-center gap-1"><Bed size={13} className="text-primary" /> {room.bedrooms === 'bedsitter' ? 'B/S' : `${room.bedrooms} BR`}</span>}
                        {room.bathrooms && <span className="flex items-center gap-1"><Bathtub size={13} className="text-primary" /> {room.bathrooms} BA</span>}
                        {room.size_sqft && <span className="flex items-center gap-1"><Ruler size={13} className="text-primary" /> {parseFloat(room.size_sqft).toLocaleString()} sqft</span>}
                      </div>
                      <button 
                        onClick={() => setShowInquiry(true)}
                        className="w-full h-8 rounded-xl text-xs font-bold text-primary border border-primary/30 bg-primary/5 hover:bg-primary hover:text-white transition-all"
                      >
                        Inquire / Book Unit
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Monthly Charges Breakdown */}
            <Card className="rounded-3xl shadow-sm border border-border bg-card">
              <CardContent className="p-6">
                <h3 className="text-base font-heading font-black text-text-primary mb-3 flex items-center gap-2">
                  <Receipt size={20} className="text-primary" weight="duotone" />
                  Monthly Charges & Deposit Breakdown
                </h3>
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between items-center py-2 border-b border-border">
                    <span className="font-medium text-text-secondary">Base Rent</span>
                    <span className="text-base font-bold text-primary">{formatPrice(property.price)}</span>
                  </div>
                  {Object.entries(property.default_charges || {}).map(([key, val]) =>
                    val > 0 && (
                      <div key={key} className="flex justify-between items-center py-1.5 border-b border-border/40">
                        <span className="capitalize text-text-secondary">{key.replace('_', ' ')}</span>
                        <span className="font-bold text-text-primary">{formatPrice(val)}</span>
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

      {/* Comparison Drawer & Modal */}
      <FloatingComparisonBar />
      <PropertyComparisonModal />

      <PublicFooter />
    </div>
  );
}
