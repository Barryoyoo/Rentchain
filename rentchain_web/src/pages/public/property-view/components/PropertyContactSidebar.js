import React from 'react';
import { Card, CardContent } from '../../../../components/ui/card';
import { Phone, Envelope, User, CalendarBlank } from '@phosphor-icons/react';

export default function PropertyContactSidebar({ property, onInquire }) {
  return (
    <Card className="sticky top-28 rounded-3xl border-primary/20 bg-primary/5 backdrop-blur-md shadow-xl overflow-hidden">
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
              <a href={`tel:${property.agent_phone}`}
                className="flex items-center gap-3 p-3.5 bg-background/50 hover:bg-background/80 rounded-2xl border border-border/40 hover:border-primary/40 transition-all group">
                <Phone size={18} className="text-primary group-hover:scale-110 transition-transform" weight="fill" />
                <span className="font-bold text-sm text-text-primary">{property.agent_phone}</span>
              </a>
            )}
            {property.agent_email && (
              <a href={`mailto:${property.agent_email}`}
                className="flex items-center gap-3 p-3.5 bg-background/50 hover:bg-background/80 rounded-2xl border border-border/40 hover:border-primary/40 transition-all group">
                <Envelope size={18} className="text-primary group-hover:scale-110 transition-transform" weight="fill" />
                <span className="font-bold text-sm text-text-primary truncate">{property.agent_email}</span>
              </a>
            )}
            {!property.agent_phone && !property.agent_email && (
              <p className="text-xs text-text-secondary italic text-center py-4">Contact info not available.</p>
            )}
          </div>

          <button onClick={onInquire}
            className="w-full h-12 rounded-2xl font-black tracking-wider text-sm text-white transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] shadow-lg flex items-center justify-center gap-2"
            style={{ background: 'linear-gradient(135deg,#10B981,#059669)', boxShadow: '0 4px 20px rgba(30,58,47,0.3)' }}>
            <CalendarBlank size={18} weight="bold" />
            BOOK / INQUIRE NOW
          </button>

          <p className="text-[9px] text-center text-text-secondary italic">
            Please mention RentChain Kenya when contacting.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
