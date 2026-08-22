import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { MapPin, BedDouble, Bath, ShieldCheck, Sparkles, Building2 } from 'lucide-react-native';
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
      className={`rounded-3xl overflow-hidden mb-6 border active:scale-[0.99] ${
        isDark 
          ? 'bg-neutral-900 border-white/15 shadow-2xl' 
          : 'bg-white border-neutral-200 shadow-lg'
      }`}
    >
      {/* Image Banner */}
      <View className={`h-52 relative ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
        <Image 
          source={{ uri: property.images?.[0] || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800' }} 
          className="w-full h-full"
          resizeMode="cover"
        />

        {/* Gradient Overlay for Top Badges */}
        <View className="absolute top-3 left-3 right-3 flex-row justify-between items-center">
          {/* Status / Verified Badge */}
          <View className="flex-row items-center gap-1.5 bg-black/75 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20">
            {property.verification_status === 'verified' ? (
              <>
                <ShieldCheck size={13} color="#10B981" />
                <Text className="text-emerald-400 text-xs font-black uppercase tracking-wider">Verified</Text>
              </>
            ) : (
              <>
                <Sparkles size={13} color="#eab308" />
                <Text className="text-yellow-400 text-xs font-black uppercase tracking-wider">Active</Text>
              </>
            )}
          </View>

          {/* Property Category Tag */}
          <View className="bg-black/75 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20">
            <Text className="text-white text-xs font-bold capitalize">
              {isBnB ? 'BnB / Stay' : property.property_type || 'Residential'}
            </Text>
          </View>
        </View>

        {/* Price Tag Pill Bottom Left */}
        <View className="absolute bottom-3 left-3 bg-neutral-950/90 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-emerald-500/50 shadow-lg flex-row items-baseline">
          <Text className="text-emerald-400 font-black text-lg">
            KES {price.toLocaleString()}
          </Text>
          <Text className="text-white/70 font-bold text-xs ml-1">{rateLabel}</Text>
        </View>
      </View>

      {/* Property Details */}
      <View className="p-5">
        <Text className={`font-black text-xl leading-tight mb-1.5 ${
          isDark ? 'text-white' : 'text-neutral-900'
        }`} numberOfLines={1}>
          {property.title}
        </Text>
        
        <View className="flex-row items-center mb-3">
          <MapPin size={15} color="#10B981" />
          <Text className={`text-sm font-medium ml-1.5 flex-1 ${
            isDark ? 'text-white/70' : 'text-neutral-600'
          }`} numberOfLines={1}>
            {property.location || 'Nairobi, Kenya'}
          </Text>
        </View>

        {/* Features / Units metadata */}
        <View className={`flex-row items-center justify-between border-t pt-3 mt-1 ${
          isDark ? 'border-white/10' : 'border-neutral-200'
        }`}>
          <View className="flex-row items-center gap-x-4">
            {property.bedrooms ? (
              <View className="flex-row items-center">
                <BedDouble size={15} color={isDark ? "#ffffff70" : "#64748b"} />
                <Text className={`text-xs font-semibold ml-1.5 capitalize ${
                  isDark ? 'text-white/80' : 'text-neutral-700'
                }`}>
                  {property.bedrooms === 'bedsitter' ? 'Bedsitter' : `${property.bedrooms} Beds`}
                </Text>
              </View>
            ) : null}

            {property.bathrooms ? (
              <View className="flex-row items-center">
                <Bath size={15} color={isDark ? "#ffffff70" : "#64748b"} />
                <Text className={`text-xs font-semibold ml-1.5 ${
                  isDark ? 'text-white/80' : 'text-neutral-700'
                }`}>
                  {property.bathrooms} Baths
                </Text>
              </View>
            ) : null}

            {property.rooms && property.rooms.length > 0 ? (
              <View className="flex-row items-center">
                <Building2 size={15} color={isDark ? "#ffffff70" : "#64748b"} />
                <Text className={`text-xs font-semibold ml-1.5 ${
                  isDark ? 'text-white/80' : 'text-neutral-700'
                }`}>
                  {property.rooms.length} Units
                </Text>
              </View>
            ) : null}
          </View>

          <View className={`px-3 py-1.5 rounded-xl border ${
            isDark 
              ? 'bg-emerald-500/15 border-emerald-500/30' 
              : 'bg-emerald-50 border-emerald-300'
          }`}>
            <Text className={`font-bold text-xs ${
              isDark ? 'text-emerald-400' : 'text-emerald-700'
            }`}>View Details →</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}
