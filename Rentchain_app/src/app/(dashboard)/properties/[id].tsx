import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Image, Dimensions, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { propertiesAPI, analyticsAPI, tenantsAPI, transactionsAPI } from '../../../services/api';
import { ArrowLeft, MapPin, BedDouble, Bath, Ruler, Building2, ShieldCheck, Clock, AlertTriangle, Users, Receipt, ChevronRight } from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams();
  const { isAdmin } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);

  useEffect(() => {
    fetchPropertyDetails();
  }, [id]);

  const fetchPropertyDetails = async () => {
    try {
      setLoading(true);
      const [propRes, anaRes, tenRes, txnRes] = await Promise.all([
        propertiesAPI.getById(id).catch(() => ({ data: null })),
        analyticsAPI.getPropertyAnalytics(id).catch(() => ({ data: null })),
        tenantsAPI.getAll({ property_id: id }).catch(() => ({ data: [] })),
        transactionsAPI.getAll({ property_id: id }).catch(() => ({ data: [] }))
      ]);

      if (!propRes.data) {
        Alert.alert('Error', 'Property not found');
        router.back();
        return;
      }

      setProperty(propRes.data);
      setAnalytics(anaRes.data);
      setTenants(tenRes.data);
      setTransactions(txnRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount || 0);
  };

  if (loading) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <ActivityIndicator size="large" color="#1E3A2F" />
      </View>
    );
  }

  if (!property) return null;

  return (
    <ScrollView className="flex-1 bg-black" contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Header Image */}
      <View className="h-64 relative bg-white/10">
        {property.images?.[0] ? (
          <Image source={{ uri: property.images[0] }} className="w-full h-full" />
        ) : (
          <View className="w-full h-full items-center justify-center">
            <Building2 size={64} color="#ffffff60" />
          </View>
        )}

        <View className="absolute top-12 left-4">
          <TouchableOpacity 
            className="w-10 h-10 bg-black/50 rounded-full items-center justify-center backdrop-blur-md"
            onPress={() => router.back()}
          >
            <ArrowLeft size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        <View className="absolute bottom-4 left-4 right-4">
          <Text className="text-3xl font-bold text-white shadow-lg">{property.title}</Text>
          <View className="flex-row items-center mt-1">
            <MapPin size={16} color="#ffffffcc" />
            <Text className="text-white/90 text-sm ml-1 font-medium shadow-md">{property.location}</Text>
          </View>
        </View>
      </View>

      <View className="px-4 py-6">
        {/* Main Info */}
        <View className="flex-row justify-between items-center bg-white/5 p-4 rounded-2xl border border-white/10 mb-6">
          <View>
            <Text className="text-xs uppercase tracking-widest text-white/60 mb-1">Monthly Rent</Text>
            <Text className="text-3xl font-bold text-[#1E3A2F]">{formatCurrency(property.price)}</Text>
          </View>
          <View className={`px-4 py-2 rounded-lg ${property.status === 'available' ? 'bg-[#1E3A2F]/20' : 'bg-orange-500/20'}`}>
            <Text className={`font-bold capitalize ${property.status === 'available' ? 'text-[#1E3A2F]' : 'text-orange-500'}`}>
              {property.status}
            </Text>
          </View>
        </View>

        {/* Stats Grid */}
        <View className="flex-row flex-wrap justify-between gap-y-4 mb-6">
          {property.bedrooms && (
            <View className="w-[48%] bg-white/5 border border-white/10 p-4 rounded-2xl items-center">
              <BedDouble size={24} color="#ffffff60" />
              <Text className="text-white font-bold text-lg mt-2 capitalize">{property.bedrooms}</Text>
              <Text className="text-white/60 text-xs">Bedrooms</Text>
            </View>
          )}
          {property.bathrooms && (
            <View className="w-[48%] bg-white/5 border border-white/10 p-4 rounded-2xl items-center">
              <Bath size={24} color="#ffffff60" />
              <Text className="text-white font-bold text-lg mt-2">{property.bathrooms}</Text>
              <Text className="text-white/60 text-xs">Bathrooms</Text>
            </View>
          )}
          {property.size_sqft && (
            <View className="w-[48%] bg-white/5 border border-white/10 p-4 rounded-2xl items-center">
              <Ruler size={24} color="#ffffff60" />
              <Text className="text-white font-bold text-lg mt-2">{property.size_sqft.toLocaleString()}</Text>
              <Text className="text-white/60 text-xs">Sq Ft</Text>
            </View>
          )}
          <View className="w-[48%] bg-white/5 border border-white/10 p-4 rounded-2xl items-center">
            <Building2 size={24} color="#ffffff60" />
            <Text className="text-white font-bold text-lg mt-2 capitalize">{property.property_type}</Text>
            <Text className="text-white/60 text-xs">Type</Text>
          </View>
        </View>

        {/* Description */}
        <View className="mb-8">
          <Text className="text-xl font-bold text-white mb-2">Description</Text>
          <Text className="text-white/70 leading-relaxed">
            {property.description || 'No description provided.'}
          </Text>
        </View>

        {/* Analytics Summary */}
        {analytics && (
          <View className="mb-8">
            <Text className="text-xl font-bold text-white mb-4">Analytics</Text>
            <View className="flex-row gap-4">
              <View className="flex-1 bg-[#1E3A2F]/10 border border-[#1E3A2F]/20 p-4 rounded-2xl">
                <Text className="text-white/60 text-xs mb-1">Rental Yield</Text>
                <Text className="text-[#1E3A2F] font-bold text-xl">{analytics.rental_yield}%</Text>
              </View>
              <View className="flex-1 bg-white/5 border border-white/10 p-4 rounded-2xl">
                <Text className="text-white/60 text-xs mb-1">Demand Index</Text>
                <Text className="text-white font-bold text-xl">{analytics.demand_index}/100</Text>
              </View>
            </View>
          </View>
        )}

        {/* Tenants Section */}
        <View className="mb-8">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-xl font-bold text-white">Current Tenants</Text>
            <View className="bg-white/10 px-3 py-1 rounded-full">
              <Text className="text-white font-bold">{tenants.length}</Text>
            </View>
          </View>
          
          {tenants.length === 0 ? (
            <View className="bg-white/5 border border-white/10 p-6 rounded-2xl items-center">
              <Users size={32} color="#ffffff40" />
              <Text className="text-white/60 mt-2">No active tenants</Text>
            </View>
          ) : (
            <View className="gap-y-3">
              {tenants.map(t => (
                <View key={t.tenant_id} className="bg-white/5 border border-white/10 p-4 rounded-2xl flex-row justify-between items-center">
                  <View>
                    <Text className="text-white font-bold text-base">{t.name}</Text>
                    <Text className="text-white/60 text-xs mt-1">{t.phone_number}</Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-[#1E3A2F] font-bold">Score: {t.screening_score}</Text>
                    <Text className="text-white/40 text-[10px] uppercase tracking-wider mt-1">Lease Active</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Recent Payments */}
        <View className="mb-4">
          <Text className="text-xl font-bold text-white mb-4">Recent Payments</Text>
          {transactions.length === 0 ? (
            <View className="bg-white/5 border border-white/10 p-6 rounded-2xl items-center">
              <Receipt size={32} color="#ffffff40" />
              <Text className="text-white/60 mt-2">No transactions recorded</Text>
            </View>
          ) : (
            <View className="gap-y-3">
              {transactions.slice(0, 5).map(txn => (
                <View key={txn.transaction_id} className="bg-white/5 border border-white/10 p-4 rounded-2xl flex-row items-center justify-between">
                  <View className="flex-row items-center">
                    <View className={`w-10 h-10 rounded-full items-center justify-center mr-3 ${txn.status === 'completed' ? 'bg-[#1E3A2F]/20' : 'bg-orange-500/20'}`}>
                      <Receipt size={16} color={txn.status === 'completed' ? '#1E3A2F' : '#f97316'} />
                    </View>
                    <View>
                      <Text className="text-white font-bold text-base">{formatCurrency(txn.amount)}</Text>
                      <Text className="text-white/60 text-xs capitalize mt-1">{txn.transaction_type.replace('_', ' ')}</Text>
                    </View>
                  </View>
                  <Text className="text-white/40 text-[10px]">
                    {new Date(txn.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

      </View>
    </ScrollView>
  );
}
