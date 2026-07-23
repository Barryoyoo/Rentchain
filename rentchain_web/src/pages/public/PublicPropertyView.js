import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { publicAPI } from '../../services/api';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import {
  MapPin, Bed, Bathtub, Ruler, Buildings, ShieldCheck, Receipt, Scroll, Phone, Envelope, User,
  CalendarBlank, ChatText, X, CheckCircle, SpinnerGap, ArrowRight
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { PublicFooter } from '../../components/layout/PublicFooter';

// ── Inquiry Modal ───────────────────────────────────────────────────────────
const InquiryModal = ({ property, onClose }) => {
  const [step, setStep] = useState('form'); // 'form' | 'success'
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    inquiry_type: 'viewing',
    name: '',
    email: '',
    phone: '',
    room_number: '',
    preferred_date: '',
    message: '',
  });

  const vacantRooms = (property.rooms || []).filter(r => r.status === 'vacant');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      toast.error('Name and email are required');
      return;
    }
    setSubmitting(true);
    try {
      await publicAPI.submitInquiry({
        property_id: property.property_id,
        ...form,
      });
      setStep('success');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const typeOptions = [
    { value: 'viewing', label: 'Schedule a Viewing', icon: CalendarBlank, desc: 'Book a physical tour of the property' },
    { value: 'general', label: 'General Inquiry', icon: ChatText, desc: 'Ask questions about the property' },
    { value: 'application', label: 'Apply to Rent', icon: Scroll, desc: 'Start your rental application' },
  ];

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 glass-overlay" />

      <div className="relative w-full max-w-lg bg-card border border-border rounded-3xl shadow-2xl overflow-hidden z-10 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-border/40 flex-shrink-0">
          <div>
            <h2 className="text-xl font-heading font-black text-text-primary">Book / Inquire</h2>
            <p className="text-xs text-text-secondary mt-0.5 truncate max-w-[280px]">{property.title}</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center hover:bg-border transition-colors"
          >
            <X size={18} className="text-text-secondary" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5">
          {step === 'success' ? (
            <div className="flex flex-col items-center text-center py-8">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <CheckCircle size={40} className="text-primary" weight="fill" />
              </div>
              <h3 className="text-2xl font-heading font-black text-text-primary mb-2">Inquiry Sent!</h3>
              <p className="text-text-secondary text-sm leading-relaxed max-w-sm">
                Your inquiry has been submitted. The agent has been notified and a confirmation email has been sent to <strong>{form.email}</strong>.
              </p>
              <p className="mt-4 text-xs text-text-secondary italic">Expect a response within 24 hours.</p>
              <Button
                onClick={onClose}
                className="mt-6 h-11 px-8 rounded-2xl bg-primary text-white font-bold hover:bg-primary/90"
              >
                Done
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Inquiry Type */}
              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2 block">
                  What are you looking for?
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {typeOptions.map(({ value, label, icon: Icon, desc }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, inquiry_type: value }))}
                      className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all ${
                        form.inquiry_type === value
                          ? 'border-primary bg-primary/8 shadow-sm'
                          : 'border-border hover:border-primary/40 bg-secondary/40'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        form.inquiry_type === value ? 'bg-primary text-white' : 'bg-border text-text-secondary'
                      }`}>
                        <Icon size={18} weight="bold" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-text-primary">{label}</p>
                        <p className="text-[11px] text-text-secondary">{desc}</p>
                      </div>
                      {form.inquiry_type === value && (
                        <CheckCircle size={18} className="text-primary ml-auto flex-shrink-0" weight="fill" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Personal Details */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-text-secondary uppercase tracking-widest block">
                  Your Details
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  placeholder="Full Name *"
                  className="w-full h-11 px-4 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="Email Address *"
                  className="w-full h-11 px-4 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
                <input
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Phone Number (optional)"
                  className="w-full h-11 px-4 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
              </div>

              {/* Unit Selection (if rooms available) */}
              {vacantRooms.length > 0 && (
                <div>
                  <label className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2 block">
                    Preferred Unit (optional)
                  </label>
                  <select
                    name="room_number"
                    value={form.room_number}
                    onChange={handleChange}
                    className="w-full h-11 px-4 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  >
                    <option value="">Any available unit</option>
                    {vacantRooms.map(r => (
                      <option key={r.room_number} value={r.room_number}>
                        {r.room_name || r.room_number} – {r.room_type?.replace('_', ' ')} (KSh {Number(r.price || 0).toLocaleString()}/mo)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Preferred Date (for viewing) */}
              {form.inquiry_type === 'viewing' && (
                <div>
                  <label className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2 block">
                    Preferred Viewing Date
                  </label>
                  <input
                    name="preferred_date"
                    type="date"
                    value={form.preferred_date}
                    onChange={handleChange}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full h-11 px-4 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  />
                </div>
              )}

              {/* Message */}
              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-widest mb-2 block">
                  Message (optional)
                </label>
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Tell the agent anything relevant..."
                  className="w-full px-4 py-3 rounded-xl border border-border bg-secondary/40 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-none"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-2xl font-black text-sm text-white bg-primary hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <SpinnerGap size={18} className="animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    Submit Inquiry
                    <ArrowRight size={18} weight="bold" />
                  </>
                )}
              </Button>

              <p className="text-[10px] text-center text-text-secondary italic">
                By submitting, you agree to be contacted by the listing agent regarding this property.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Main Page ───────────────────────────────────────────────────────────────
const PublicPropertyView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState(null);
  const [error, setError] = useState(null);
  const [showInquiry, setShowInquiry] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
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
    <div className="min-h-screen bg-transparent relative pb-12 overflow-x-hidden">
      <div className="ambient-bg" />

      {/* Inquiry Modal */}
      {showInquiry && (
        <InquiryModal property={property} onClose={() => setShowInquiry(false)} />
      )}

      {/* Navigation */}
      <nav className="sticky top-0 z-50 glass-header border-b border-border/40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Button
              onClick={() => navigate('/login')}
              className="h-10 px-5 flex items-center justify-center rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-95 border-none"
              style={{ background: 'linear-gradient(135deg,#10b981,#059669)', boxShadow: '0 2px 16px rgba(16,185,129,0.4)' }}>
              Login
            </Button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-5xl font-heading font-black text-text-primary tracking-tight">{property.title}</h1>
            <p className="text-text-secondary mt-3 flex items-center gap-2 font-medium">
              <MapPin size={20} className="text-primary animate-pulse" /> {property.location}
            </p>
          </div>
          <div className="glass-panel p-5 rounded-2xl border border-primary/20 bg-primary/5 shadow-lg max-w-xs">
            <p className="text-[10px] text-text-secondary uppercase tracking-widest font-black mb-1 opacity-70">Starting From</p>
            <p className="text-3xl font-heading font-black text-primary">{formatCurrency(property.price)}<span className="text-xs font-normal text-text-secondary">/mo</span></p>
          </div>
        </div>

        {/* Hero Image with Floating Badges */}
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
          
          {/* Floating Badges */}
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

          {/* Quick Inquire CTA over image */}
          <div className="absolute bottom-6 right-6">
            <button
              onClick={() => setShowInquiry(true)}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl font-black text-sm text-white shadow-xl backdrop-blur-md transition-all hover:scale-105 active:scale-95"
              style={{ background: 'linear-gradient(135deg,#1a5c4a,#2d8c6e)', boxShadow: '0 4px 24px rgba(26,92,74,0.5)' }}
            >
              <CalendarBlank size={18} weight="bold" />
              Book a Viewing
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Features Row */}
            {(() => {
              const vacantRooms = (property.rooms || []).filter(r => r.status === 'vacant');
              const prices = vacantRooms.map(r => r.price || 0).filter(p => p > 0);
              const minPrice = prices.length > 0 ? Math.min(...prices) : property.price;
              const maxPrice = prices.length > 0 ? Math.max(...prices) : property.price;
              const types = [...new Set(vacantRooms.map(r => r.room_type).filter(Boolean))];
              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-5 glass-panel rounded-2xl flex flex-col items-center justify-center text-center border border-border/40 hover:border-primary/40 transition-colors shadow-sm">
                    <Buildings size={28} className="text-primary mb-2" weight="duotone" />
                    <span className="text-lg font-black text-text-primary">{vacantRooms.length}</span>
                    <span className="text-[9px] text-text-secondary uppercase font-black tracking-widest mt-1">Available Units</span>
                  </div>
                  <div className="p-5 glass-panel rounded-2xl flex flex-col items-center justify-center text-center border border-border/40 hover:border-primary/40 transition-colors shadow-sm">
                    <Bed size={28} className="text-primary mb-2" weight="duotone" />
                    <span className="text-xs font-black capitalize text-center leading-tight truncate w-full text-text-primary">
                      {types.length > 0 ? types.map(t => t.replace('_', ' ')).join(', ') : '—'}
                    </span>
                    <span className="text-[9px] text-text-secondary uppercase font-black tracking-widest mt-1">Unit Types</span>
                  </div>
                  <div className="p-5 glass-panel rounded-2xl flex flex-col items-center justify-center text-center border border-border/40 hover:border-primary/40 transition-colors shadow-sm">
                    <Receipt size={28} className="text-primary mb-2" weight="duotone" />
                    <span className="text-xs font-black text-text-primary">{formatCurrency(minPrice)}</span>
                    {maxPrice > minPrice && <span className="text-[9px] text-text-secondary font-bold">to {formatCurrency(maxPrice)}</span>}
                    <span className="text-[9px] text-text-secondary uppercase font-black tracking-widest mt-1">Rent Range</span>
                  </div>
                  <div className="p-5 glass-panel rounded-2xl flex flex-col items-center justify-center text-center border border-border/40 hover:border-primary/40 transition-colors shadow-sm">
                    <ShieldCheck size={28} className="text-primary mb-2" weight="duotone" />
                    <span className="text-sm font-black capitalize text-text-primary truncate w-full">{property.property_type?.replace('_', ' ')}</span>
                    <span className="text-[9px] text-text-secondary uppercase font-black tracking-widest mt-1">Type</span>
                  </div>
                </div>
              );
            })()}

            {/* Description */}
            <section className="glass-panel p-6 rounded-3xl border border-border/40 shadow-sm space-y-4">
              <h3 className="text-lg font-heading font-black text-text-primary flex items-center gap-2">
                <div className="w-1.5 h-5 bg-primary rounded-full"></div>
                Description
              </h3>
              <p className="text-text-secondary leading-relaxed text-base italic">
                {property.description || 'Experience comfort and style in this well-appointed property managed by RentChain.'}
              </p>
            </section>

            {/* Amenities */}
            {property.amenities?.length > 0 && (
              <section className="glass-panel p-6 rounded-3xl border border-border/40 shadow-sm space-y-4">
                <h3 className="text-lg font-heading font-black text-text-primary flex items-center gap-2">
                  <div className="w-1.5 h-5 bg-primary rounded-full"></div>
                  Amenities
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

            {/* Available Units List */}
            {(property.rooms || []).length > 0 && (
              <section className="space-y-4">
                <h3 className="text-lg font-heading font-black text-text-primary flex items-center gap-2">
                  <div className="w-1.5 h-5 bg-primary rounded-full"></div>
                  Available Units
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(property.rooms || []).filter(r => r.status === 'vacant').map((room, i) => (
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
                      <p className="text-xl font-black text-primary mb-3">{formatCurrency(room.price || 0)}<span className="text-xs font-normal text-text-secondary">/mo</span></p>
                      <div className="flex gap-4 text-[10px] text-text-secondary font-black tracking-wider uppercase mb-4">
                        {room.bedrooms && <span className="flex items-center gap-1"><Bed size={14} className="text-primary" /> {room.bedrooms === 'bedsitter' ? 'B/S' : `${room.bedrooms} BR`}</span>}
                        {room.bathrooms && <span className="flex items-center gap-1"><Bathtub size={14} className="text-primary" /> {room.bathrooms} BA</span>}
                        {room.size_sqft && <span className="flex items-center gap-1"><Ruler size={14} className="text-primary" /> {parseFloat(room.size_sqft).toLocaleString()} sqft</span>}
                      </div>
                      <button
                        onClick={() => setShowInquiry(true)}
                        className="w-full h-9 rounded-xl text-xs font-black text-primary border border-primary/30 bg-primary/5 hover:bg-primary hover:text-white transition-all group-hover:border-primary"
                      >
                        Inquire About This Unit
                      </button>
                    </div>
                  ))}
                  {(property.rooms || []).filter(r => r.status === 'vacant').length === 0 && (
                    <p className="col-span-full text-center text-text-secondary italic py-8">No units currently available. Check back soon.</p>
                  )}
                </div>
              </section>
            )}

            {/* Charges */}
            <Card className="rounded-3xl glass-panel shadow-sm border border-border/40 overflow-hidden bg-card/40">
              <CardContent className="p-6">
                <h3 className="text-lg font-heading font-black text-text-primary mb-4 flex items-center gap-2">
                  <Receipt size={22} className="text-primary" weight="duotone" />
                  Monthly Charges Details
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2.5 border-b border-border/40">
                    <span className="font-bold text-text-secondary text-sm">Base Rent</span>
                    <span className="text-lg font-black text-primary">{formatCurrency(property.price)}</span>
                  </div>
                  {Object.entries(property.default_charges || {}).map(([key, val]) => (
                    val > 0 && (
                      <div key={key} className="flex justify-between items-center py-2.5 border-b border-border/20">
                        <span className="text-xs font-bold capitalize text-text-secondary">{key.replace('_', ' ')}</span>
                        <span className="font-black text-sm text-text-primary">{formatCurrency(val)}</span>
                      </div>
                    )
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Contact Details (Sidebar) */}
          <div className="space-y-6">
            <Card className="sticky top-28 rounded-3xl border-primary/20 bg-primary/5/30 backdrop-blur-md shadow-xl overflow-hidden">
              <CardContent className="p-6">
                <h3 className="text-lg font-heading font-black text-text-primary mb-4 flex items-center gap-2">
                  <User size={22} className="text-primary" weight="duotone" />
                  Contact Details
                </h3>
                <div className="space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white">
                      <User size={20} weight="fill" />
                    </div>
                    <div>
                      <p className="text-[9px] uppercase tracking-widest font-black text-text-secondary opacity-60">Listed By</p>
                      <p className="text-base font-bold text-text-primary">{property.agent_name || 'RentChain Agent'}</p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {property.agent_phone && (
                      <a href={`tel:${property.agent_phone}`} className="flex items-center gap-3 p-3.5 bg-background/50 hover:bg-background/80 rounded-2xl border border-border/40 hover:border-primary/40 transition-all group">
                        <Phone size={18} className="text-primary group-hover:scale-110 transition-transform" weight="fill" />
                        <span className="font-bold text-sm text-text-primary">{property.agent_phone}</span>
                      </a>
                    )}
                    {property.agent_email && (
                      <a href={`mailto:${property.agent_email}`} className="flex items-center gap-3 p-3.5 bg-background/50 hover:bg-background/80 rounded-2xl border border-border/40 hover:border-primary/40 transition-all group">
                        <Envelope size={18} className="text-primary group-hover:scale-110 transition-transform" weight="fill" />
                        <span className="font-bold text-sm text-text-primary truncate">{property.agent_email}</span>
                      </a>
                    )}
                    {!property.agent_phone && !property.agent_email && (
                      <p className="text-xs text-text-secondary italic text-center py-4">Contact info not available.</p>
                    )}
                  </div>

                  {/* Primary CTA */}
                  <button
                    onClick={() => setShowInquiry(true)}
                    className="w-full h-12 rounded-2xl font-black tracking-wider text-sm text-white transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] shadow-lg flex items-center justify-center gap-2"
                    style={{ background: 'linear-gradient(135deg,#1a5c4a,#2d8c6e)', boxShadow: '0 4px 20px rgba(26,92,74,0.3)' }}
                  >
                    <CalendarBlank size={18} weight="bold" />
                    BOOK / INQUIRE NOW
                  </button>

                  <p className="text-[9px] text-center text-text-secondary italic">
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
