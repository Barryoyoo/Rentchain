import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { MapPin, BedDouble, Bath, ShieldCheck, Building2, ArrowRight } from 'lucide-react-native';
import { useAppTheme } from '../../contexts/ThemeContext';

export function PropertyCard({ 
  property, 
  onPress 
}: { 
  property: any; 
  onPress?: () => void;
}) {
  const { isDark } = useAppTheme();
  const isBnB = property.property_type === 'bnb' || property.property_type === 'short_term' || property.listing_type === 'nightly';
  const price = property.price || property.rent_amount || 0;
  const rateLabel = isBnB ? '/night' : '/mo';

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      router.push(`/(dashboard)/properties/${property.property_id}` as any);
    }
  };

  return (
    <TouchableOpacity 
      onPress={handlePress}
      activeOpacity={0.88}
      className={`rounded-2xl overflow-hidden mb-5 border shadow-sm ${
        isDark 
          ? 'bg-[#141A17] border-[#222E27]' 
          : 'bg-white border-[#E2E8E4]'
      }`}
    >
      {/* Image Banner */}
      <View className="h-52 relative bg-neutral-800">
        <Image 
          source={{ uri: property.images?.[0] || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800' }} 
          className="w-full h-full"
          resizeMode="cover"
        />

        {/* Top Badges */}
        <View className="absolute top-3 left-3 right-3 flex-row justify-between items-center">
          <View className="flex-row items-center gap-1 bg-black/80 px-2.5 py-1 rounded-md border border-white/10">
            <ShieldCheck size={12} color="#A3C9B6" />
            <Text className="text-white/90 text-[10px] font-semibold uppercase tracking-wider">Verified</Text>
          </View>

          <View className="bg-black/80 px-2.5 py-1 rounded-md border border-white/10">
            <Text className="text-white/90 text-[10px] font-medium capitalize">
              {isBnB ? 'Short Stay' : property.property_type || 'Residential'}
            </Text>
          </View>
        </View>

        {/* Price Tag Pill */}
        <View className="absolute bottom-3 left-3 bg-black/80 px-3 py-1.5 rounded-lg border border-white/10 flex-row items-baseline">
          <Text className={`font-bold text-base ${isDark ? 'text-[#A3C9B6]' : 'text-[#F0F5F2]'}`}>
            KES {price.toLocaleString()}
          </Text>
          <Text className="text-white/70 text-xs ml-1">{rateLabel}</Text>
        </View>
      </View>

      {/* Property Details */}
      <View className="p-4">
        <Text className={`font-bold text-base mb-1 ${
          isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
        }`} numberOfLines={1}>
          {property.title}
        </Text>
        
        <View className="flex-row items-center mb-3">
          <MapPin size={13} color={isDark ? "#8C9B93" : "#637069"} />
          <Text className={`text-xs ml-1 flex-1 ${
            isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
          }`} numberOfLines={1}>
            {property.location || 'Nairobi, Kenya'}
          </Text>
        </View>

        {/* Features / Units metadata */}
        <View className={`flex-row items-center justify-between border-t pt-3 ${
          isDark ? 'border-[#222E27]' : 'border-[#EEF2EF]'
        }`}>
          <View className="flex-row items-center gap-x-4">
            {property.bedrooms ? (
              <View className="flex-row items-center">
                <BedDouble size={14} color={isDark ? "#8C9B93" : "#637069"} />
                <Text className={`text-xs ml-1 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                }`}>
                  {property.bedrooms === 'bedsitter' ? 'Bedsitter' : `${property.bedrooms} Bed`}
                </Text>
              </View>
            ) : null}

            {property.bathrooms ? (
              <View className="flex-row items-center">
                <Bath size={14} color={isDark ? "#8C9B93" : "#637069"} />
                <Text className={`text-xs ml-1 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                }`}>
                  {property.bathrooms} Bath
                </Text>
              </View>
            ) : null}

            {property.rooms && property.rooms.length > 0 ? (
              <View className="flex-row items-center">
                <Building2 size={14} color={isDark ? "#8C9B93" : "#637069"} />
                <Text className={`text-xs ml-1 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                }`}>
                  {property.rooms.length} Units
                </Text>
              </View>
            ) : null}
          </View>

          <View className="flex-row items-center gap-1">
            <Text className={`text-xs font-semibold ${
              isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'
            }`}>Details</Text>
            <ArrowRight size={12} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}
