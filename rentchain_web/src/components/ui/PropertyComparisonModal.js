import React from 'react';
import { useComparison } from '../../contexts/ComparisonContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { Link } from 'react-router-dom';
import {
  X,
  Scales,
  CheckCircle,
  XCircle,
  MapPin,
  Bed,
  Bathtub,
  ShieldCheck,
  WhatsappLogo,
  ArrowRight,
  Trash
} from '@phosphor-icons/react';

export const PropertyComparisonModal = () => {
  const { comparedProperties, removeProperty, clearComparison, isModalOpen, setIsModalOpen } = useComparison();
  const { formatPrice } = useCurrency();

  if (!isModalOpen || comparedProperties.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md animate-in fade-in duration-200 font-sans">
      <div className="bg-card text-card-foreground border border-border w-full max-w-6xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden glass-card">
        {/* Header */}
        <div className="px-6 py-5 border-b border-border bg-[#141A17] text-white flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] flex items-center justify-center">
              <Scales size={22} className="text-[#A3C9B6]" />
            </div>
            <div>
              <h2 className="font-heading font-black text-lg text-[#F0F5F2]">Property Comparison</h2>
              <p className="text-xs text-[#8C9B93]">Comparing {comparedProperties.length} selected properties side-by-side</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={clearComparison}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition-all"
            >
              <Trash size={14} />
              Clear All
            </button>
            <button
              onClick={() => setIsModalOpen(false)}
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors border border-white/10"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Comparison Table / Matrix */}
        <div className="flex-1 overflow-x-auto overflow-y-auto p-6">
          <div className="min-w-[700px]">
            <div className="grid" style={{ gridTemplateColumns: `200px repeat(${comparedProperties.length}, minmax(220px, 1fr))` }}>
              {/* Header Row: Images & Titles */}
              <div className="p-4 font-bold text-xs uppercase tracking-wider text-text-secondary border-b border-border flex items-end">
                Property Details
              </div>
              {comparedProperties.map((p) => {
                const pid = p.property_id || p.id;
                const img = p.images?.[0] || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600';
                return (
                  <div key={pid} className="p-4 border-b border-l border-border relative flex flex-col">
                    <button
                      onClick={() => removeProperty(pid)}
                      className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-black/60 hover:bg-rose-600 text-white flex items-center justify-center transition-colors"
                      title="Remove from comparison"
                    >
                      <X size={12} weight="bold" />
                    </button>
                    <div className="h-32 w-full rounded-xl overflow-hidden mb-3 bg-surface-alt">
                      <img src={img} alt={p.title} className="w-full h-full object-cover" />
                    </div>
                    <h4 className="font-bold text-sm text-text-primary line-clamp-1">{p.title}</h4>
                    <p className="text-xs text-text-secondary flex items-center gap-1 mt-0.5 line-clamp-1">
                      <MapPin size={12} className="text-primary" /> {p.location}
                    </p>
                  </div>
                );
              })}

              {/* Row: Pricing */}
              <div className="p-4 text-xs font-bold uppercase tracking-wider text-text-secondary border-b border-border bg-surface-alt/30 flex items-center">
                Price / Rate
              </div>
              {comparedProperties.map((p) => (
                <div key={p.property_id || p.id} className="p-4 border-b border-l border-border bg-surface-alt/30 font-bold text-sm text-primary flex items-center">
                  {formatPrice(p.price)}
                  <span className="text-[10px] text-text-secondary font-normal ml-1">
                    {p.property_type === 'bnb' ? '/ night' : p.listing_type === 'sale' ? 'purchase' : '/ mo'}
                  </span>
                </div>
              ))}

              {/* Row: Type */}
              <div className="p-4 text-xs font-bold uppercase tracking-wider text-text-secondary border-b border-border flex items-center">
                Property Type
              </div>
              {comparedProperties.map((p) => (
                <div key={p.property_id || p.id} className="p-4 border-b border-l border-border capitalize text-xs text-text-primary flex items-center">
                  {p.property_type || 'Residential'} ({p.listing_type || 'Rental'})
                </div>
              ))}

              {/* Row: Bed / Bath */}
              <div className="p-4 text-xs font-bold uppercase tracking-wider text-text-secondary border-b border-border bg-surface-alt/30 flex items-center">
                Bedrooms & Baths
              </div>
              {comparedProperties.map((p) => (
                <div key={p.property_id || p.id} className="p-4 border-b border-l border-border bg-surface-alt/30 text-xs text-text-primary flex items-center gap-3">
                  <span className="flex items-center gap-1"><Bed size={14} className="text-primary" /> {p.bedrooms || '1'} Bed</span>
                  <span className="flex items-center gap-1"><Bathtub size={14} className="text-primary" /> {p.bathrooms || '1'} Bath</span>
                </div>
              ))}

              {/* Row: Land Registry Status */}
              <div className="p-4 text-xs font-bold uppercase tracking-wider text-text-secondary border-b border-border flex items-center">
                Land Registry Verified
              </div>
              {comparedProperties.map((p) => (
                <div key={p.property_id || p.id} className="p-4 border-b border-l border-border text-xs flex items-center gap-1.5">
                  {p.title_deed_number ? (
                    <span className="text-primary font-bold flex items-center gap-1">
                      <ShieldCheck size={16} weight="fill" /> LR #{p.title_deed_number}
                    </span>
                  ) : (
                    <span className="text-text-secondary flex items-center gap-1">
                      <CheckCircle size={15} /> Verified Agent Space
                    </span>
                  )}
                </div>
              ))}

              {/* Row: 360° Walkthrough */}
              <div className="p-4 text-xs font-bold uppercase tracking-wider text-text-secondary border-b border-border bg-surface-alt/30 flex items-center">
                360° Tour Available
              </div>
              {comparedProperties.map((p) => {
                const has360 = Boolean(p.video_url || p.video || p.tour_url);
                return (
                  <div key={p.property_id || p.id} className="p-4 border-b border-l border-border bg-surface-alt/30 text-xs flex items-center gap-1.5">
                    {has360 ? (
                      <span className="text-primary font-bold flex items-center gap-1">
                        <CheckCircle size={16} weight="fill" /> HD Virtual Tour
                      </span>
                    ) : (
                      <span className="text-text-secondary flex items-center gap-1">
                        <XCircle size={16} /> Photo Tour Only
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Row: Actions */}
              <div className="p-4 text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center">
                Actions
              </div>
              {comparedProperties.map((p) => {
                const pid = p.property_id || p.id;
                const agentPhone = (p.agent_phone || '+254791087502').replace(/[^0-9]/g, '');
                const waMessage = encodeURIComponent(`Hello, I am inquiring about ${p.title} (${formatPrice(p.price)}) listed on RentChain.`);
                const waUrl = `https://wa.me/${agentPhone}?text=${waMessage}`;

                return (
                  <div key={pid} className="p-4 border-l border-border flex flex-col gap-2">
                    <Link
                      to={`/properties/${pid}`}
                      onClick={() => setIsModalOpen(false)}
                      className="w-full py-2.5 px-3 rounded-xl font-bold text-xs text-white bg-primary hover:bg-primary/90 flex items-center justify-center gap-1.5 transition-all text-center"
                    >
                      View Details <ArrowRight size={14} />
                    </Link>

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 rounded-xl font-bold text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center gap-1.5 transition-all text-center"
                    >
                      <WhatsappLogo size={15} weight="fill" /> WhatsApp
                    </a>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const FloatingComparisonBar = () => {
  const { comparedProperties, clearComparison, setIsModalOpen } = useComparison();

  if (comparedProperties.length === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[999] animate-in slide-in-from-bottom duration-200">
      <div className="bg-[#141A17] text-white border border-[#2D5A47] px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-4 glass-card">
        <div className="flex items-center gap-2">
          <Scales size={20} className="text-[#A3C9B6]" />
          <span className="text-xs font-bold text-[#F0F5F2]">{comparedProperties.length} Properties in Comparison</span>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-[#1E3A2F] hover:bg-[#2D5A47] text-white border border-[#3E6554] transition-all shadow-md active:scale-95"
        >
          Compare Now
        </button>

        <button
          onClick={clearComparison}
          className="text-xs text-[#8C9B93] hover:text-rose-400 font-medium transition-colors"
        >
          Clear
        </button>
      </div>
    </div>
  );
};
