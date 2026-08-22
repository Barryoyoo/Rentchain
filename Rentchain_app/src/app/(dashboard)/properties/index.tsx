import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Image, TextInput, Alert } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { propertiesAPI, verificationsAPI } from '../../../services/api';
import { Building2, Plus, MapPin, Search, BedDouble, Bath, ShieldCheck, Clock, Eye, Edit2, Trash2 } from 'lucide-react-native';

export default function PropertiesScreen() {
  const { isAdmin, isAgent } = useAuth();
  const { isDark } = useAppTheme();
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const response = await propertiesAPI.getAll({});
      setProperties(response.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
    const interval = setInterval(fetchProperties, 30000);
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
              await propertiesAPI.delete(property.property_id);
              fetchProperties();
            } catch (err) {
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

  const filteredProperties = properties.filter(prop =>
    prop.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prop.location?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <ScrollView 
      className={`flex-1 px-4 pt-6 ${isDark ? 'bg-black' : 'bg-neutral-50'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
    >
      {/* Header */}
      <View className="mb-6 flex-row justify-between items-center">
        <View>
          <Text className={`text-3xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Properties
          </Text>
          <Text className={`${isDark ? 'text-white/60' : 'text-neutral-500'} mt-1 text-sm`}>
            Manage your real estate portfolio
          </Text>
        </View>
        {(isAdmin || isAgent) && (
          <TouchableOpacity 
            onPress={() => router.push('/(dashboard)/properties/new')}
            className="bg-emerald-600 flex-row items-center px-4 py-2.5 rounded-xl shadow-md active:scale-95 border border-emerald-500/30"
          >
            <Plus size={18} color="#fff" />
            <Text className="text-white font-bold ml-1.5 text-sm">Add Property</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search Bar */}
      <View className={`border rounded-2xl px-4 py-3 flex-row items-center mb-6 shadow-sm ${
        isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
      }`}>
        <Search size={18} color="#10B981" />
        <TextInput 
          className={`flex-1 ml-3 font-medium text-sm ${
            isDark ? 'text-white' : 'text-neutral-900'
          }`}
          placeholder="Search by title or location..."
          placeholderTextColor={isDark ? "#ffffff50" : "#94a3b8"}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {/* Properties List */}
      {loading ? (
        <ActivityIndicator size="large" color="#10B981" className="mt-10" />
      ) : filteredProperties.length === 0 ? (
        <View className={`items-center justify-center mt-6 p-8 border border-dashed rounded-3xl ${
          isDark ? 'border-white/15 bg-neutral-900/50' : 'border-neutral-200 bg-white'
        }`}>
          <Building2 size={48} color={isDark ? "#ffffff40" : "#94a3b8"} />
          <Text className={`font-bold mt-4 text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            No properties found
          </Text>
        </View>
      ) : (
        <View className="gap-y-6">
          {filteredProperties.map((property) => (
            <View 
              key={property.property_id} 
              className={`border rounded-3xl overflow-hidden shadow-lg ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className={`h-48 relative ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
                {property.images?.[0] ? (
                  <Image source={{ uri: property.images[0] }} className="w-full h-full" resizeMode="cover" />
                ) : (
                  <View className="w-full h-full items-center justify-center">
                    <Building2 size={48} color={isDark ? "#ffffff60" : "#94a3b8"} />
                  </View>
                )}
                
                {/* Badges */}
                <View className="absolute top-3 left-3 flex-row gap-2">
                  {property.verification_status === 'verified' && (
                    <View className="bg-emerald-600 px-3 py-1 rounded-full flex-row items-center shadow-md">
                      <ShieldCheck size={12} color="#fff" />
                      <Text className="text-white text-xs font-black ml-1 uppercase">Verified</Text>
                    </View>
                  )}
                  {property.verification_status === 'pending' && (
                    <View className="bg-yellow-500 px-3 py-1 rounded-full flex-row items-center shadow-md">
                      <Clock size={12} color="#fff" />
                      <Text className="text-white text-xs font-black ml-1 uppercase">Pending</Text>
                    </View>
                  )}
                </View>
              </View>

              <View className="p-5">
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 pr-3">
                    <Text className={`text-lg font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                      {property.title}
                    </Text>
                    <View className="flex-row items-center mt-1">
                      <MapPin size={14} color="#10B981" />
                      <Text className={`text-sm ml-1 ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>
                        {property.location}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-emerald-500 font-black text-lg">
                    {formatCurrency(property.price)}
                    <Text className={`text-xs font-normal ${isDark ? 'text-white/50' : 'text-neutral-500'}`}>
                      {property.property_type === 'bnb' ? '/night' : '/mo'}
                    </Text>
                  </Text>
                </View>

                {/* Features */}
                <View className={`flex-row items-center mt-4 border-t pt-4 gap-x-4 ${
                  isDark ? 'border-white/10' : 'border-neutral-200'
                }`}>
                  {property.bedrooms ? (
                    <View className="flex-row items-center">
                      <BedDouble size={16} color={isDark ? "#ffffff60" : "#64748b"} />
                      <Text className={`text-xs ml-1 font-semibold capitalize ${
                        isDark ? 'text-white/70' : 'text-neutral-700'
                      }`}>
                        {property.bedrooms === 'bedsitter' ? 'Bedsitter' : `${property.bedrooms} Beds`}
                      </Text>
                    </View>
                  ) : null}
                  {property.bathrooms ? (
                    <View className="flex-row items-center">
                      <Bath size={16} color={isDark ? "#ffffff60" : "#64748b"} />
                      <Text className={`text-xs ml-1 font-semibold ${
                        isDark ? 'text-white/70' : 'text-neutral-700'
                      }`}>
                        {property.bathrooms} Baths
                      </Text>
                    </View>
                  ) : null}
                  {property.rooms && property.rooms.length > 0 ? (
                    <View className="flex-row items-center">
                      <Building2 size={16} color={isDark ? "#ffffff60" : "#64748b"} />
                      <Text className={`text-xs ml-1 font-semibold ${
                        isDark ? 'text-white/70' : 'text-neutral-700'
                      }`}>
                        {property.rooms.length} Units
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Actions */}
                <View className={`flex-row mt-4 pt-4 border-t gap-x-2 ${
                  isDark ? 'border-white/10' : 'border-neutral-200'
                }`}>
                  <TouchableOpacity 
                    onPress={() => router.push(`/(dashboard)/properties/${property.property_id}` as any)}
                    className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center border active:scale-95 ${
                      isDark 
                        ? 'bg-white/10 border-white/10' 
                        : 'bg-neutral-100 border-neutral-200'
                    }`}
                  >
                    <Eye size={16} color={isDark ? "#fff" : "#121614"} />
                    <Text className={`font-bold ml-1.5 text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                      View
                    </Text>
                  </TouchableOpacity>

                  {(isAdmin || isAgent) && (
                    <>
                      <TouchableOpacity 
                        className={`w-11 rounded-xl items-center justify-center border active:scale-95 ${
                          isDark ? 'bg-white/10 border-white/10' : 'bg-neutral-100 border-neutral-200'
                        }`}
                        onPress={() => router.push(`/(dashboard)/properties/${property.property_id}/edit` as any)}
                      >
                        <Edit2 size={16} color={isDark ? "#fff" : "#121614"} />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        className="w-11 bg-red-500/15 border border-red-500/20 rounded-xl items-center justify-center active:scale-95"
                        onPress={() => handleDelete(property)}
                      >
                        <Trash2 size={16} color="#ef4444" />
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
