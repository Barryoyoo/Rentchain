import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Image, TextInput, Alert } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { propertiesAPI, verificationsAPI } from '../../../services/api';
import { Building2, Plus, MapPin, Search, BedDouble, Bath, Ruler, ShieldCheck, Clock, AlertTriangle, Eye, Edit2, Trash2 } from 'lucide-react-native';

export default function PropertiesScreen() {
  const { isAdmin, isAgent } = useAuth();
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const response = await propertiesAPI.getAll({});
      setProperties(response.data);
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

  const handleRequestVerification = async (propertyId: string) => {
    try {
      await verificationsAPI.request(propertyId);
      Alert.alert('Success', 'Verification requested');
      fetchProperties();
    } catch (err) {
      Alert.alert('Error', 'Failed to request verification');
    }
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
    <ScrollView className="flex-1 bg-black px-4 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Header */}
      <View className="mb-6 flex-row justify-between items-center">
        <View>
          <Text className="text-3xl font-bold text-white">Properties</Text>
          <Text className="text-white/60 mt-1">Manage your portfolio</Text>
        </View>
        {(isAdmin || isAgent) && (
          <TouchableOpacity 
            onPress={() => router.push('/(dashboard)/properties/new')}
            className="bg-[#1E3A2F] flex-row items-center px-4 py-2 rounded-xl"
          >
            <Plus size={20} color="#fff" />
            <Text className="text-white font-bold ml-2">Add</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search */}
      <View className="bg-white/10 rounded-xl px-4 py-3 flex-row items-center mb-6">
        <Search size={20} color="#ffffff60" />
        <TextInput 
          className="flex-1 ml-3 text-white"
          placeholder="Search properties..."
          placeholderTextColor="#ffffff60"
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {/* Properties List */}
      {loading ? (
        <ActivityIndicator size="large" color="#1E3A2F" className="mt-10" />
      ) : filteredProperties.length === 0 ? (
        <View className="items-center justify-center mt-10">
          <Building2 size={48} color="#ffffff60" />
          <Text className="text-white/60 mt-4 text-lg">No properties found</Text>
        </View>
      ) : (
        <View className="gap-y-6">
          {filteredProperties.map((property) => (
            <View key={property.property_id} className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
              <View className="h-48 bg-white/10 relative">
                {property.images?.[0] ? (
                  <Image source={{ uri: property.images[0] }} className="w-full h-full" />
                ) : (
                  <View className="w-full h-full items-center justify-center">
                    <Building2 size={48} color="#ffffff60" />
                  </View>
                )}
                
                {/* Badges */}
                <View className="absolute top-3 left-3 flex-row gap-2">
                  {property.verification_status === 'verified' && (
                    <View className="bg-[#1E3A2F] px-2 py-1 rounded-md flex-row items-center">
                      <ShieldCheck size={12} color="#fff" />
                      <Text className="text-white text-xs font-bold ml-1">Verified</Text>
                    </View>
                  )}
                  {property.verification_status === 'pending' && (
                    <View className="bg-yellow-500 px-2 py-1 rounded-md flex-row items-center">
                      <Clock size={12} color="#fff" />
                      <Text className="text-white text-xs font-bold ml-1">Pending</Text>
                    </View>
                  )}
                </View>
              </View>

              <View className="p-4">
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Text className="text-lg font-bold text-white">{property.title}</Text>
                    <View className="flex-row items-center mt-1">
                      <MapPin size={14} color="#ffffff60" />
                      <Text className="text-white/60 text-sm ml-1">{property.location}</Text>
                    </View>
                  </View>
                  <Text className="text-[#1E3A2F] font-bold text-lg">{formatCurrency(property.price)}</Text>
                </View>

                {/* Features */}
                <View className="flex-row items-center mt-4 border-t border-white/10 pt-4 gap-x-4">
                  {property.bedrooms && (
                    <View className="flex-row items-center">
                      <BedDouble size={16} color="#ffffff60" />
                      <Text className="text-white/60 text-sm ml-1 capitalize">
                        {property.bedrooms === 'bedsitter' ? 'Bedsitter' : `${property.bedrooms} Beds`}
                      </Text>
                    </View>
                  )}
                  {property.bathrooms && (
                    <View className="flex-row items-center">
                      <Bath size={16} color="#ffffff60" />
                      <Text className="text-white/60 text-sm ml-1">{property.bathrooms} Baths</Text>
                    </View>
                  )}
                </View>

                {/* Actions */}
                <View className="flex-row mt-4 pt-4 border-t border-white/10 gap-x-2">
                  <TouchableOpacity 
                    onPress={() => router.push(`/(dashboard)/properties/${property.property_id}` as any)}
                    className="flex-1 bg-white/10 py-2 rounded-xl flex-row items-center justify-center"
                  >
                    <Eye size={16} color="#fff" />
                    <Text className="text-white font-bold ml-2">View</Text>
                  </TouchableOpacity>

                  {(isAdmin || isAgent) && (
                    <>
                      <TouchableOpacity 
                        className="w-10 bg-white/10 rounded-xl items-center justify-center"
                        onPress={() => router.push(`/(dashboard)/properties/${property.property_id}/edit` as any)}
                      >
                        <Edit2 size={16} color="#fff" />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        className="w-10 bg-red-500/20 rounded-xl items-center justify-center"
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
