import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from './card';
import { useCurrency } from '../../contexts/CurrencyContext';
import { useComparison } from '../../contexts/ComparisonContext';
import {
  Buildings,
  MapPin,
  SealCheck,
  ArrowRight,
  Bed,
  Tag,
  Key,
  Sparkle,
  Scales,
  WhatsappLogo
} from '@phosphor-icons/react';

export const PropertyCard = ({ property }) => {
  const { formatPrice } = useCurrency();
  const { toggleCompare, isCompared } = useComparison();

  const propertyId = property.property_id || property.id;
  const isBnB = property.property_type === 'bnb' || property.listing_type === 'bnb' || property.property_type === 'short_term' || property.listing_type === 'nightly';
  const isSale = property.listing_type === 'sale' || property.listing_type === 'for_sale' || property.property_type === 'sale' || property.property_type === 'land';
  const isRental = !isBnB && !isSale;

  const availableRooms = (property.rooms || []).filter(r => r.status === 'vacant');
  const prices = availableRooms.map(r => r.price || 0).filter(p => p > 0);
  const minPrice = prices.length > 0 ? Math.min(...prices) : (property.price || 0);
  const hasVaryingPrices = prices.length > 1 && Math.max(...prices) !== Math.min(...prices);

  const bedroomCounts = [...new Set(availableRooms.map(r => r.bedrooms).filter(Boolean))].sort();
  const bedroomSummary = bedroomCounts.length > 0 
    ? bedroomCounts.map(b => b === 'bedsitter' ? 'B/S' : `${b}BR`).join(', ')
    : null;

  const compared = isCompared(propertyId);

  const agentPhone = (property.agent_phone || '+254791087502').replace(/[^0-9]/g, '');
  const waMessage = encodeURIComponent(`Hello, I am inquiring about ${property.title} (${formatPrice(minPrice)}) listed on RentChain.`);
  const waUrl = `https://wa.me/${agentPhone}?text=${waMessage}`;

  return (
    <Card className="group overflow-hidden hover:shadow-2xl transition-all duration-500 rounded-2xl flex flex-col h-full border border-border hover:border-primary/50 bg-card text-card-foreground">
      <div className="relative h-64 overflow-hidden shrink-0">
        {property.images && property.images.length > 0 ? (
          <img 
            src={property.images[0]} 
            alt={property.title} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
          />
        ) : (
          <div className="w-full h-full bg-secondary flex items-center justify-center">
            <Buildings size={48} className="text-muted-foreground opacity-20" />
          </div>
        )}
        
        {/* Top Badges */}
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          {isBnB && (
            <span className="bg-[#1E3A2F]/90 backdrop-blur-md text-[#F0F5F2] border border-[#2D5A47] px-3 py-1 rounded-full text-[10px] font-bold tracking-wider self-start shadow-md flex items-center gap-1">
              <Sparkle size={12} weight="fill" className="text-[#A3C9B6]" />
              BNB • SHORT STAY
            </span>
          )}
          {isSale && (
            <span className="bg-[#1E3A2F]/90 backdrop-blur-md text-[#F0F5F2] border border-[#2D5A47] px-3 py-1 rounded-full text-[10px] font-bold tracking-wider self-start shadow-md flex items-center gap-1">
              <Tag size={12} weight="fill" className="text-[#A3C9B6]" />
              FOR SALE
            </span>
          )}
          {isRental && (
            <span className="bg-[#1E3A2F]/90 backdrop-blur-md text-[#F0F5F2] border border-[#2D5A47] px-3 py-1 rounded-full text-[10px] font-bold tracking-wider self-start shadow-md flex items-center gap-1">
              <Key size={12} weight="fill" className="text-[#A3C9B6]" />
              FOR RENT
            </span>
          )}
        </div>

        {/* Top Right Quick Actions (Compare & WhatsApp) */}
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleCompare(property);
            }}
            title={compared ? "Remove from comparison" : "Add to comparison"}
            className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-all shadow-md ${
              compared
                ? 'bg-primary text-white scale-110'
                : 'bg-black/60 hover:bg-black/80 text-white/90 border border-white/20'
            }`}
          >
            <Scales size={15} weight={compared ? "bold" : "regular"} />
          </button>
        </div>

        {/* Price Box */}
        <div className="absolute bottom-4 right-4">
          <span className="backdrop-blur-md px-3.5 py-1.5 rounded-xl text-base font-bold shadow-lg flex flex-col items-end border bg-black/75 border-white/20 text-[#A3C9B6]">
             <span className="text-[9px] uppercase font-bold tracking-wider text-white/70">
               {hasVaryingPrices ? 'Starting From' : isSale ? 'Purchase Price' : isBnB ? 'Nightly Rate' : 'Monthly Rent'}
             </span>
             <span className="flex items-baseline gap-1 font-black text-white">
               {formatPrice(minPrice)}
               {isBnB ? (
                 <span className="text-[11px] font-normal text-white/80">/night</span>
               ) : isRental ? (
                 <span className="text-[11px] font-normal text-white/80">/mo</span>
               ) : null}
             </span>
          </span>
        </div>
      </div>

      <CardContent className="p-6 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-lg font-heading font-bold text-text-primary group-hover:text-primary transition-colors line-clamp-1">
            {property.title}
          </h3>
          <div className="flex items-center text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded text-[10px] font-bold flex-shrink-0">
            <SealCheck size={13} weight="fill" className="mr-1 text-primary" />
            VERIFIED
          </div>
        </div>

        <div className="flex items-center text-text-secondary text-xs mb-3">
          <MapPin size={14} className="mr-1 text-primary" />
          <span className="truncate">{property.location}</span>
        </div>
        
        {bedroomSummary && (
          <div className="flex items-center gap-2 mb-3 px-3 py-1.5 bg-surface-alt rounded-lg border border-border/50">
            <Bed size={15} className="text-primary" />
            <span className="text-[11px] font-bold text-text-primary uppercase tracking-wider">{bedroomSummary} Available</span>
          </div>
        )}

        <p className="text-text-secondary text-xs line-clamp-2 mb-5 flex-grow">
          {property.description || "A verified premium living space managed by RentChain, ensuring security and comfort."}
        </p>
        
        <div className="pt-3 border-t border-border flex items-center justify-between mt-auto gap-2">
          <Link 
            to={`/properties/${propertyId}`} 
            className="font-bold text-xs flex items-center text-primary hover:text-primary-hover group/link py-1.5"
          >
            {isBnB ? 'Book Stay' : isSale ? 'View Details' : 'View & Apply'}
            <ArrowRight size={14} className="ml-1 group-hover/link:translate-x-1 transition-transform" />
          </Link>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all"
            title="Chat via WhatsApp"
          >
            <WhatsappLogo size={14} weight="fill" />
            <span>WhatsApp</span>
          </a>
        </div>
      </CardContent>
    </Card>
  );
};
