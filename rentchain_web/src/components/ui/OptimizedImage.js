import React, { useState } from 'react';

export const OptimizedImage = ({
  src,
  alt = 'RentChain Property Image',
  className = '',
  aspectRatio = 'aspect-[16/10]',
  priority = false
}) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  // Fallback image if source is missing or fails
  const fallbackSrc = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80';
  const displaySrc = error || !src ? fallbackSrc : src;

  return (
    <div className={`relative overflow-hidden ${aspectRatio} ${className} bg-[#18211C]`}>
      {/* Blur / Skeleton Placeholder Shimmer */}
      {!loaded && (
        <div className="absolute inset-0 bg-gradient-to-r from-[#141A17] via-[#1E2722] to-[#141A17] animate-pulse" />
      )}

      <img
        src={displaySrc}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setError(true);
          setLoaded(true);
        }}
        className={`w-full h-full object-cover transition-all duration-700 ${
          loaded ? 'opacity-100 scale-100 blur-0' : 'opacity-0 scale-105 blur-md'
        }`}
      />
    </div>
  );
};
