import React from 'react';
import { Card, CardContent } from '../../../../components/ui/card';
import { Phone, Envelope, User, CalendarBlank, WhatsappLogo, Scales } from '@phosphor-icons/react';
import { useCurrency } from '../../../../contexts/CurrencyContext';
import { useComparison } from '../../../../contexts/ComparisonContext';

export default function PropertyContactSidebar({ property, onInquire }) {
  const { formatPrice } = useCurrency();
  const { toggleCompare, isCompared } = useComparison();
  
  const propertyId = property.property_id || property.id;
  const compared = isCompared(propertyId);

  const agentPhone = (property.agent_phone || '+254791087502').replace(/[^0-9]/g, '');
  const waMessage = encodeURIComponent(`Hello, I am interested in ${property.title} located in ${property.location} (${formatPrice(property.price)}) on RentChain.`);
  const waUrl = `https://wa.me/${agentPhone}?text=${waMessage}`;

  return (
    <Card className="sticky top-28 rounded-3xl border-border bg-card shadow-xl overflow-hidden glass-card">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-heading font-black text-text-primary flex items-center gap-2">
            <User size={20} className="text-primary" weight="duotone" />
            Direct Contact & Booking
          </h3>

          <button
            onClick={() => toggleCompare(property)}
            className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all ${
              compared 
                ? 'bg-primary text-white border-primary' 
                : 'bg-surface-alt border-border text-text-secondary hover:text-text-primary'
            }`}
            title={compared ? "Remove from comparison" : "Add to comparison"}
          >
            <Scales size={15} />
            <span>{compared ? 'Comparing' : 'Compare'}</span>
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-surface-alt border border-border">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <User size={20} weight="fill" />
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-widest font-black text-text-secondary">Verified Host / Agent</p>
              <p className="text-sm font-bold text-text-primary">{property.agent_name || 'RentChain Verified Host'}</p>
            </div>
          </div>

          <div className="space-y-2">
            {/* WhatsApp Quick Chat */}
            <a 
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 p-3.5 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-800 dark:text-emerald-300 rounded-2xl border border-emerald-500/30 transition-all font-bold text-xs"
            >
              <WhatsappLogo size={18} weight="fill" />
              Chat via WhatsApp (Instant Reply)
            </a>

            {property.agent_phone && (
              <a href={`tel:${property.agent_phone}`}
                className="flex items-center gap-3 p-3 bg-surface-alt hover:bg-surface rounded-2xl border border-border transition-all group">
                <Phone size={16} className="text-primary" weight="fill" />
                <span className="font-bold text-xs text-text-primary">{property.agent_phone}</span>
              </a>
            )}

            {property.agent_email && (
              <a href={`mailto:${property.agent_email}`}
                className="flex items-center gap-3 p-3 bg-surface-alt hover:bg-surface rounded-2xl border border-border transition-all group">
                <Envelope size={16} className="text-primary" weight="fill" />
                <span className="font-bold text-xs text-text-primary truncate">{property.agent_email}</span>
              </a>
            )}
          </div>

          {/* Book / Inquire Button */}
          <button 
            onClick={onInquire}
            className="w-full h-12 rounded-2xl font-black tracking-wider text-xs text-white transition-all bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 flex items-center justify-center gap-2 active:scale-95"
          >
            <CalendarBlank size={17} weight="bold" />
            {property.property_type === 'bnb' ? 'RESERVE STAY' : 'BOOK / SCHEDULE VIEWING'}
          </button>

          <p className="text-[10px] text-center text-text-secondary">
            Verified transaction guarantee with zero broker fees.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
