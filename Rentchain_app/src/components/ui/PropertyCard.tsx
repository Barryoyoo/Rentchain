import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';

export function PropertyCard({ property }: { property: any }) {
  return (
    <View className="bg-[#1a2130] rounded-2xl overflow-hidden mb-6 border border-white/5">
      <View className="h-48 relative">
        <Image 
          source={{ uri: property.images?.[0] || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800' }} 
          className="w-full h-full"
          resizeMode="cover"
        />
        <View className="absolute top-3 right-3 bg-black/60 px-3 py-1 rounded-full border border-white/20">
          <Text className="text-white text-xs font-bold capitalize">{property.status}</Text>
        </View>
        <View className="absolute bottom-3 left-3 bg-[#10b981] px-3 py-1 rounded-full shadow-lg">
          <Text className="text-white font-bold text-sm">KES {property.rent_amount?.toLocaleString()}</Text>
        </View>
      </View>
      <View className="p-4 space-y-2">
        <Text className="text-white font-bold text-lg">{property.title}</Text>
        <Text className="text-white/60 text-sm">{property.location}</Text>
        <View className="flex-row items-center space-x-3 mt-2">
          <Text className="text-white/50 text-xs capitalize">{property.property_type}</Text>
          {property.rooms && property.rooms.length > 0 && (
            <Text className="text-white/50 text-xs">• {property.rooms.length} units</Text>
          )}
        </View>
      </View>
    </View>
  );
}
