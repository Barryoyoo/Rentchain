import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from './card';
import { Buildings, MapPin, SealCheck, ArrowRight, Bed, Bathtub, Ruler } from '@phosphor-icons/react';

export const PropertyCard = ({ property }) => {
  // Logic to calculate price range and unit summary
  const availableRooms = (property.rooms || []).filter(r => r.status === 'vacant');
  const prices = availableRooms.map(r => r.price || 0).filter(p => p > 0);
  const minPrice = prices.length > 0 ? Math.min(...prices) : (property.price || 0);
  const hasVaryingPrices = prices.length > 1 && Math.max(...prices) !== Math.min(...prices);

  // Get unique bedroom counts
  const bedroomCounts = [...new Set(availableRooms.map(r => r.bedrooms).filter(Boolean))].sort();
  const bedroomSummary = bedroomCounts.length > 0 
    ? bedroomCounts.map(b => b === 'bedsitter' ? 'B/S' : `${b}BR`).join(', ')
    : null;

  return (
    <Card className="group overflow-hidden border-border bg-card hover:shadow-xl transition-all duration-500 rounded-2xl flex flex-col h-full">
      <div className="relative h-64 overflow-hidden shrink-0">
        {property.images && property.images.length > 0 ? (
          <img 
            src={property.images[0]} 
            alt={property.title} 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
          />
        ) : (
          <div className="w-full h-full bg-secondary flex items-center justify-center">
            <Buildings size={48} className="text-muted-foreground opacity-20" />
          </div>
        )}
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          <span className="bg-surface-alt/90 text-primary border border-primary/30 px-3 py-1 rounded-full text-[10px] font-black tracking-widest backdrop-blur-sm self-start">
            {property.property_type.replace('_', ' ').toUpperCase()}
          </span>
          {property.listing_type === 'sale' && (
            <span className="bg-amber-500/90 text-white px-3 py-1 rounded-full text-[10px] font-black tracking-widest backdrop-blur-sm self-start">
              FOR SALE
            </span>
          )}
        </div>
        <div className="absolute bottom-4 right-4">
          <span className="bg-card/90 text-primary px-3 py-1 rounded-lg text-lg font-bold shadow-lg backdrop-blur-sm flex flex-col items-end">
             <span className="text-[10px] uppercase font-black tracking-tighter opacity-70">
               {hasVaryingPrices ? 'Starting From' : (property.listing_type === 'sale' ? 'Sale Price' : 'Monthly Rent')}
             </span>
             KES {minPrice.toLocaleString()}
          </span>
        </div>
      </div>
      <CardContent className="p-6 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-xl font-heading font-bold text-text-primary group-hover:text-primary transition-colors line-clamp-1">
            {property.title}
          </h3>
          <div className="flex items-center text-success bg-surface-alt border border-success/30 px-2 py-0.5 rounded text-[10px] font-black flex-shrink-0">
            <SealCheck size={14} weight="fill" className="mr-1" />
            VERIFIED
          </div>
        </div>
        <div className="flex items-center text-text-secondary text-sm mb-4">
          <MapPin size={16} className="mr-1 text-primary" />
          {property.location}
        </div>
        
        {bedroomSummary && (
          <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-surface-alt rounded-lg border border-border/50">
            <Bed size={16} className="text-primary" />
            <span className="text-xs font-bold text-text-primary uppercase tracking-wider">{bedroomSummary} Available</span>
          </div>
        )}

        <p className="text-text-secondary text-xs line-clamp-2 mb-6 flex-grow">
          {property.description || "A premium living space managed by RentChain, ensuring security and comfort for all tenants."}
        </p>
        
        <div className="pt-4 border-t border-border flex justify-between items-center mt-auto">
          <Link to={`/properties/${property.property_id}`} className="text-primary font-bold text-sm flex items-center group/link">
            View Details
            <ArrowRight size={16} className="ml-1 group-hover/link:translate-x-1 transition-transform" />
          </Link>
          <span className="text-[10px] text-muted-foreground italic uppercase font-bold tracking-widest opacity-60">
            {availableRooms.length} Units Left
          </span>
        </div>
      </CardContent>
    </Card>
  );
};
