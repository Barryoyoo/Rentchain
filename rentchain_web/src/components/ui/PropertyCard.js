import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from './card';
import { Buildings, MapPin, SealCheck, ArrowRight, Bed, Bathtub, Ruler, Tag, Key, Sparkle } from '@phosphor-icons/react';

export const PropertyCard = ({ property }) => {
  const isBnB = property.property_type === 'bnb' || property.listing_type === 'bnb' || property.property_type === 'short_term' || property.listing_type === 'nightly';
  const isSale = property.listing_type === 'sale' || property.listing_type === 'for_sale' || property.property_type === 'sale' || property.property_type === 'land';
  const isRental = !isBnB && !isSale;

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
    <Card className={`group overflow-hidden hover:shadow-2xl transition-all duration-500 rounded-2xl flex flex-col h-full border ${
      isBnB ? 'hover:border-amber-500/50' : isSale ? 'hover:border-violet-500/50' : 'hover:border-primary/50'
    }`}>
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
        
        {/* Top Badges */}
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          {isBnB && (
            <span className="bg-amber-600/90 backdrop-blur-md text-white border border-amber-400/40 px-3 py-1 rounded-full text-[10px] font-black tracking-widest self-start shadow-md flex items-center gap-1">
              <Sparkle size={12} weight="fill" />
              BNB • SHORT STAY
            </span>
          )}
          {isSale && (
            <span className="bg-violet-600/90 backdrop-blur-md text-white border border-violet-400/40 px-3 py-1 rounded-full text-[10px] font-black tracking-widest self-start shadow-md flex items-center gap-1">
              <Tag size={12} weight="fill" />
              FOR SALE
            </span>
          )}
          {isRental && (
            <span className="bg-emerald-600/90 backdrop-blur-md text-white border border-emerald-400/40 px-3 py-1 rounded-full text-[10px] font-black tracking-widest self-start shadow-md flex items-center gap-1">
              <Key size={12} weight="fill" />
              FOR RENT
            </span>
          )}
        </div>

        {/* Price Box */}
        <div className="absolute bottom-4 right-4">
          <span className={`backdrop-blur-md px-3.5 py-1.5 rounded-xl text-lg font-bold shadow-lg flex flex-col items-end border ${
            isBnB 
              ? 'bg-black/70 border-amber-500/30 text-amber-400' 
              : isSale 
              ? 'bg-black/70 border-violet-500/30 text-violet-300' 
              : 'bg-black/70 border-white/20 text-emerald-400'
          }`}>
             <span className="text-[9px] uppercase font-black tracking-wider text-white/70">
               {hasVaryingPrices ? 'Starting From' : isSale ? 'Purchase Price' : isBnB ? 'Nightly Rate' : 'Monthly Rent'}
             </span>
             <span className="flex items-baseline gap-1 font-black">
               KES {minPrice.toLocaleString()}
               {isBnB ? (
                 <span className="text-xs font-normal text-white/80">/night</span>
               ) : isRental ? (
                 <span className="text-xs font-normal text-white/80">/mo</span>
               ) : null}
             </span>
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
          <MapPin size={16} className={`mr-1 ${isBnB ? 'text-amber-500' : isSale ? 'text-violet-500' : 'text-emerald-500'}`} />
          {property.location}
        </div>
        
        {bedroomSummary && (
          <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-surface-alt rounded-lg border border-border/50">
            <Bed size={16} className={isBnB ? 'text-amber-500' : isSale ? 'text-violet-500' : 'text-emerald-500'} />
            <span className="text-xs font-bold text-text-primary uppercase tracking-wider">{bedroomSummary} Available</span>
          </div>
        )}

        <p className="text-text-secondary text-xs line-clamp-2 mb-6 flex-grow">
          {property.description || "A verified premium living space managed by RentChain, ensuring security and comfort."}
        </p>
        
        <div className="pt-4 border-t border-border flex justify-between items-center mt-auto">
          <Link to={`/properties/${property.property_id}`} className={`font-bold text-sm flex items-center group/link ${
            isBnB ? 'text-amber-600 hover:text-amber-500' : isSale ? 'text-violet-600 hover:text-violet-500' : 'text-emerald-600 hover:text-emerald-500'
          }`}>
            {isBnB ? 'Book Stay' : isSale ? 'View Sale Details' : 'View Details'}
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
