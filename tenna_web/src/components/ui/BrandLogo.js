import React from 'react';
import { Link } from 'react-router-dom';

export const BrandLogo = ({ companyName, logoUrl, href = "/", size = "default" }) => {
  const isLarge = size === "large";
  const isDefaultBrand = !companyName || companyName === "RentChain" || companyName === "Tenna";

  return (
    <Link to={href} className="flex items-center gap-2 group">
      {isDefaultBrand && !logoUrl ? (
        <div className={`${isLarge ? 'h-14 w-48' : 'h-11 w-40'} flex items-center justify-start group-hover:scale-105 transition-transform duration-300`}>
          <img 
            src="/logo-banner.png" 
            alt="Tenna Kenya" 
            className="h-full w-auto object-contain" 
          />
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <div className={`${isLarge ? 'h-14 w-14' : 'h-11 w-11'} flex items-center justify-center group-hover:scale-105 transition-transform duration-300`}>
            <img 
              src={logoUrl || "/logo.png"} 
              alt={companyName || "Tenna"} 
              className="h-full w-full object-contain" 
            />
          </div>
          <div className="flex flex-col justify-center">
            <span className={`${isLarge ? 'text-3xl' : 'text-2xl'} font-heading font-black tracking-tight text-primary leading-none`}>
              {companyName}
            </span>
          </div>
        </div>
      )}
    </Link>
  );
};
