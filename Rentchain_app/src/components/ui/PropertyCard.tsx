import React from 'react';
import { View, Text, Image } from 'react-native';

export function PropertyCard({ property }: { property: any }) {
  return (
    <View className="bg-white dark:bg-brand-cardDark rounded-2xl overflow-hidden mb-6 border border-brand-borderLight dark:border-brand-borderDark">
      <View className="h-48 relative">
        <Image 
          source={{ uri: property.images?.[0] || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800' }} 
          className="w-full h-full"
          resizeMode="cover"
        />
        <View className="absolute top-3 right-3 bg-[#121614]/80 px-3 py-1 rounded-full border border-brand-borderLight/30">
          <Text className="text-white text-xs font-bold capitalize">{property.status}</Text>
        </View>
        <View className="absolute bottom-3 left-3 bg-brand-green px-3 py-1.5 rounded-xl shadow-sm border border-brand-greenLight/20">
          <Text className="text-white font-bold text-sm">KES {property.rent_amount?.toLocaleString()}</Text>
        </View>
      </View>
      <View className="p-4 space-y-1">
        <Text className="text-brand-charcoal dark:text-brand-cream font-bold text-lg">{property.title}</Text>
        <Text className="text-brand-charcoal/60 dark:text-brand-cream/60 text-sm">{property.location}</Text>
        <View className="flex-row items-center space-x-3 mt-2">
          <Text className="text-brand-charcoal/50 dark:text-brand-cream/50 text-xs capitalize">{property.property_type}</Text>
          {property.rooms && property.rooms.length > 0 && (
            <Text className="text-brand-charcoal/50 dark:text-brand-cream/50 text-xs">• {property.rooms.length} units</Text>
          )}
        </View>
      </View>
    </View>
  );
}
