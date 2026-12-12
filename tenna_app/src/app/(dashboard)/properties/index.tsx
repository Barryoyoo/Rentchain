import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Image, TextInput, Alert } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { propertiesAPI } from '../../../services/api';
import { resolveImageUrl } from '../../../services/client';
import { PropertyListSkeleton } from '../../../components/ui/SkeletonSuite';
import { CacheService } from '../../../services/cache';
import { OfflineBanner } from '../../../components/ui/OfflineBanner';
import { AppHaptics } from '../../../utils/haptics';
import { Building2, Plus, MapPin, Search, BedDouble, Bath, ShieldCheck, Clock, Eye, Edit2, Trash2 } from 'lucide-react-native';

export default function PropertiesScreen() {
  const { isAdmin, isAgent } = useAuth();
  const { isDark } = useAppTheme();
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchProperties = async () => {
    try {
      const response = await propertiesAPI.getAll({});
      if (response.data) {
        const raw = response.data;
        const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.properties) ? raw.properties : []);
        setProperties(list);
        setIsOffline(false);
        await CacheService.properties.set(list);
      }
    } catch (err) {
      console.warn('Properties fetch failed, loading offline cache:', err);
      const cached = await CacheService.properties.get(2880);
      if (cached && cached.length > 0) {
        setProperties(cached);
        setIsOffline(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 1. Instant load from cache
    CacheService.properties.get(2880).then((cached) => {
      if (cached && cached.length > 0 && properties.length === 0) {
        setProperties(cached);
        setLoading(false);
      }
    });

    // 2. Fetch fresh from network
    fetchProperties();
    const interval = setInterval(fetchProperties, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleDelete = (property: any) => {
    Alert.alert(
      'Delete Property',
      `Are you sure you want to delete "${property.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              AppHaptics.impactMedium();
              await propertiesAPI.delete(property.property_id);
              AppHaptics.notificationSuccess();
              fetchProperties();
            } catch (err) {
              AppHaptics.notificationError();
              Alert.alert('Error', 'Failed to delete property');
            }
          }
        }
      ]
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount || 0);
  };

  const propertyList = Array.isArray(properties) ? properties : [];
  const filteredProperties = propertyList.filter(prop => {
    if (!prop) return false;
    const titleMatch = (prop.title || '').toLowerCase().includes(searchTerm.toLowerCase());
    const locStr = typeof prop.location === 'object' && prop.location !== null
      ? `${prop.location.address || ''} ${prop.location.city || ''} ${prop.location.neighborhood || ''}`
      : String(prop.location || '');
    const locMatch = locStr.toLowerCase().includes(searchTerm.toLowerCase());
    return titleMatch || locMatch;
  });

  return (
    <ScrollView 
      className={`flex-1 px-5 pt-5 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View className="mb-5 flex-row justify-between items-center">
        <View>
          <Text className={`text-xl font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
            Properties
          </Text>
          <Text className={`${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'} text-xs mt-0.5`}>
            Manage listing inventory and units
          </Text>
        </View>
        {(isAdmin || isAgent) && (
          <TouchableOpacity 
            onPress={() => {
              AppHaptics.impactLight();
              router.push('/(dashboard)/properties/new');
            }}
            className="bg-[#1E3A2F] border border-[#2D5A47] flex-row items-center px-3.5 py-2 rounded-xl"
          >
            <Plus size={15} color="#F0F5F2" />
            <Text className="text-[#F0F5F2] font-semibold ml-1 text-xs">Add Property</Text>
          </TouchableOpacity>
        )}
      </View>

      <OfflineBanner visible={isOffline} onRetry={fetchProperties} />

      {/* Search Bar */}
      <View className={`border rounded-xl px-3.5 py-2.5 flex-row items-center mb-5 ${
        isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
      }`}>
        <Search size={16} color={isDark ? "#8C9B93" : "#637069"} />
        <TextInput 
          className={`flex-1 ml-2.5 text-xs ${
            isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
          }`}
          placeholder="Search by title or location..."
          placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {/* Properties List */}
      {loading ? (
        <PropertyListSkeleton count={3} />
      ) : filteredProperties.length === 0 ? (
        <View className={`items-center justify-center mt-4 p-8 border border-dashed rounded-2xl ${
          isDark ? 'border-[#222E27] bg-[#141A17]/40' : 'border-[#E2E8E4] bg-white'
        }`}>
          <Building2 size={36} color={isDark ? "#5C6B63" : "#94A39B"} />
          <Text className={`font-semibold mt-3 text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
            No properties found
          </Text>
        </View>
      ) : (
        <View className="gap-y-4">
          {filteredProperties.map((property) => (
            <View 
              key={property.property_id} 
              className={`border rounded-2xl overflow-hidden shadow-sm ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <View className="h-44 relative bg-neutral-800">
                {property.images?.[0] ? (
                  <Image source={{ uri: resolveImageUrl(property.images[0]) }} className="w-full h-full" resizeMode="cover" />
                ) : (
                  <View className="w-full h-full items-center justify-center">
                    <Building2 size={36} color={isDark ? "#5C6B63" : "#94A39B"} />
                  </View>
                )}
                
                {/* Badges */}
                <View className="absolute top-3 left-3 flex-row gap-2">
                  {property.verification_status === 'verified' && (
                    <View className="bg-[#1E3A2F]/90 border border-[#2D5A47] px-2.5 py-1 rounded-md flex-row items-center">
                      <ShieldCheck size={11} color="#A3C9B6" />
                      <Text className="text-white text-[10px] font-semibold ml-1 uppercase">Verified</Text>
                    </View>
                  )}
                  {property.verification_status === 'pending' && (
                    <View className="bg-black/75 px-2.5 py-1 rounded-md flex-row items-center border border-white/10">
                      <Clock size={11} color="#eab308" />
                      <Text className="text-white text-[10px] font-medium ml-1 uppercase">Pending</Text>
                    </View>
                  )}
                </View>
              </View>

              <View className="p-4">
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 pr-3">
                    <Text className={`text-base font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                      {property.title}
                    </Text>
                    <View className="flex-row items-center mt-1">
                      <MapPin size={12} color={isDark ? "#8C9B93" : "#637069"} />
                      <Text className={`text-xs ml-1 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                        {property.location}
                      </Text>
                    </View>
                  </View>
                  <Text className={`font-bold text-base ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                    {formatCurrency(property.price)}
                    <Text className={`text-xs font-normal ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                      {property.property_type === 'bnb' ? '/night' : '/mo'}
                    </Text>
                  </Text>
                </View>

                {/* Features */}
                <View className={`flex-row items-center mt-3 border-t pt-3 gap-x-4 ${
                  isDark ? 'border-[#222E27]' : 'border-[#EEF2EF]'
                }`}>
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

                {/* Actions */}
                <View className={`flex-row mt-3.5 pt-3 border-t gap-x-2 ${
                  isDark ? 'border-[#222E27]' : 'border-[#EEF2EF]'
                }`}>
                  <TouchableOpacity 
                    onPress={() => router.push(`/(dashboard)/properties/${property.property_id}` as any)}
                    className={`flex-1 py-2 rounded-xl flex-row items-center justify-center border ${
                      isDark 
                        ? 'bg-[#181F1C] border-[#2A3530]' 
                        : 'bg-[#F7F9F7] border-[#D6DDD8]'
                    }`}
                  >
                    <Eye size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
                    <Text className={`font-semibold ml-1.5 text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>
                      View
                    </Text>
                  </TouchableOpacity>

                  {(isAdmin || isAgent) && (
                    <>
                      <TouchableOpacity 
                        className={`w-9 rounded-xl items-center justify-center border ${
                          isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                        }`}
                        onPress={() => router.push(`/(dashboard)/properties/${property.property_id}/edit` as any)}
                      >
                        <Edit2 size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        className="w-9 bg-red-500/10 border border-red-500/20 rounded-xl items-center justify-center"
                        onPress={() => handleDelete(property)}
                      >
                        <Trash2 size={14} color="#ef4444" />
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
