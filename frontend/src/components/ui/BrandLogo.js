import React from 'react';
import { Buildings } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';

export const BrandLogo = ({ companyName, logoUrl, href = "/" }) => {
  return (
    <Link to={href} className="flex items-center gap-2 group">
      <div className="flex items-center gap-3">
        {logoUrl ? (
          <div className="h-10 w-auto overflow-hidden rounded-lg shadow-sm">
            <img src={logoUrl} alt={companyName || "RentChain"} className="h-full w-auto object-contain" />
          </div>
        ) : (
          <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform duration-300 border border-primary/20">
            <Buildings size={24} className="text-primary" weight="duotone" />
          </div>
        )}
        <div className="flex flex-col">
          <span className="text-2xl font-heading font-black tracking-tight text-primary leading-none">
            {companyName || import.meta.env.VITE_SITE_NAME || "RentChain"}
          </span>
          {!companyName && (
            <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-text-secondary opacity-60">
              {import.meta.env.VITE_SITE_LOCALE || "Kenya"}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};
