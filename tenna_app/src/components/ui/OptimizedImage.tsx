import React, { useState } from 'react';
import { View, Image, ActivityIndicator } from 'react-native';

export function OptimizedImage({
  src,
  className = 'w-full h-56',
  resizeMode = 'cover' as const,
}: {
  src?: string | null;
  className?: string;
  resizeMode?: 'cover' | 'contain' | 'stretch';
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  const fallback = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000&auto=format&fit=crop&q=80';
  const uri = error || !src ? fallback : src;

  return (
    <View className={`relative overflow-hidden bg-[#16201B] ${className}`}>
      {!loaded && (
        <View className="absolute inset-0 items-center justify-center bg-[#18211C]">
          <ActivityIndicator size="small" color="#A3C9B6" />
        </View>
      )}

      <Image
        source={{ uri }}
        resizeMode={resizeMode}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setError(true);
          setLoaded(true);
        }}
        className={`w-full h-full ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </View>
  );
}
