import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { tenantsAPI, propertiesAPI } from '../../../../services/api';
import { ArrowLeft, Printer, Building2, MapPin, User, FileText, Calendar, ScrollText } from 'lucide-react-native';

export default function LeaseAgreementScreen() {
  const { id } = useLocalSearchParams();
  const [tenant, setTenant] = useState<any>(null);
  const [property, setProperty] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      let tenantData;

      if (id) {
        const tRes = await tenantsAPI.getById(id);
        tenantData = tRes.data;
      } else {
        const tRes = await tenantsAPI.getMe();
        tenantData = tRes.data;
      }

      setTenant(tenantData);
      const pRes = await propertiesAPI.getById(tenantData.property_id);
      setProperty(pRes.data);
    } catch (err) {
      Alert.alert('Error', 'Failed to load lease details');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `KES ${amount?.toLocaleString() || 0}`;
  };

  if (loading) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  if (!tenant || !property) {
    return (
      <View className="flex-1 bg-black items-center justify-center px-4">
        <Text className="text-white/60 text-center">Lease document not found.</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black">
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 pt-6 pb-4 bg-white/5 border-b border-white/10">
        <View className="flex-row items-center">
          <TouchableOpacity onPress={() => router.back()} className="mr-4">
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-white">Lease Agreement</Text>
        </View>
        <TouchableOpacity 
          className="bg-[#10B981] px-4 py-2 rounded-xl flex-row items-center opacity-90"
        >
          <Printer size={16} color="#fff" />
          <Text className="text-white font-bold ml-2 text-xs">Print</Text>
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 p-4" contentContainerStyle={{ paddingBottom: 100 }}>
        <View className="bg-white p-6 rounded-xl">
          {/* Document Header */}
          <View className="items-center mb-8 border-b-2 border-black pb-4">
            <Building2 size={40} color="#000" className="mb-2" />
            <Text className="text-xl font-black text-black text-center">RESIDENTIAL LEASE AGREEMENT</Text>
            <Text className="text-black/60 text-[10px] mt-1 tracking-widest font-mono uppercase">
              Property Management Platform
            </Text>
          </View>

          <View className="flex-row justify-between mb-8">
            <View>
              <Text className="text-black/60 text-[8px] uppercase font-bold tracking-widest">Document Ref</Text>
              <Text className="text-black font-mono text-xs">LEASE-{tenant.tenant_id?.slice(-8).toUpperCase()}</Text>
            </View>
            <View className="items-end">
              <Text className="text-black/60 text-[8px] uppercase font-bold tracking-widest">Date</Text>
              <Text className="text-black text-xs">{new Date(tenant.created_at).toLocaleDateString()}</Text>
            </View>
          </View>

          {/* Parties */}
          <View className="mb-8">
            <View className="flex-row items-center mb-3 pb-2 border-b border-black/10">
              <User size={16} color="#000" />
              <Text className="font-bold text-black ml-2">1. THE PARTIES</Text>
            </View>
            <View className="gap-y-4">
              <View>
                <Text className="text-black/60 text-[10px] uppercase font-bold tracking-widest">Landlord</Text>
                <Text className="text-black font-bold">{property.owner_name}</Text>
                <Text className="text-black/60 text-xs">RentChain Properties Administrator</Text>
              </View>
              <View>
                <Text className="text-black/60 text-[10px] uppercase font-bold tracking-widest">Tenant</Text>
                <Text className="text-black font-bold underline">{tenant.name}</Text>
                <Text className="text-black/60 text-xs">ID Number: {tenant.id_number}</Text>
              </View>
            </View>
          </View>

          {/* Premise */}
          <View className="mb-8">
            <View className="flex-row items-center mb-3 pb-2 border-b border-black/10">
              <MapPin size={16} color="#000" />
              <Text className="font-bold text-black ml-2">2. THE PREMISE</Text>
            </View>
            <View className="bg-black/5 p-4 rounded-lg">
              <Text className="font-bold text-black mb-1">{property.title}</Text>
              <Text className="text-black/60 text-xs mb-3">{property.location}</Text>
              <View className="flex-row justify-between border-t border-black/10 pt-3">
                <View>
                  <Text className="text-black/60 text-[10px] uppercase font-bold tracking-widest">Unit</Text>
                  <Text className="font-bold text-black text-lg">Unit {tenant.room_number}</Text>
                </View>
                <View className="items-end">
                  <Text className="text-black/60 text-[10px] uppercase font-bold tracking-widest">Type</Text>
                  <Text className="text-black text-sm capitalize">{property.property_type}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Charges */}
          <View className="mb-8">
            <View className="flex-row items-center mb-3 pb-2 border-b border-black/10">
              <Calendar size={16} color="#000" />
              <Text className="font-bold text-black ml-2">3. CHARGES & PAYMENTS</Text>
            </View>
            <View className="border border-black/10 rounded-lg overflow-hidden">
              <View className="flex-row justify-between bg-black/5 p-3 border-b border-black/10">
                <Text className="text-black/60 text-[10px] uppercase font-bold">Charge Type</Text>
                <Text className="text-black/60 text-[10px] uppercase font-bold">Monthly Amount</Text>
              </View>
              <View className="flex-row justify-between p-3 border-b border-black/10">
                <Text className="text-black font-medium">Base Rent</Text>
                <Text className="text-black font-bold">{formatCurrency(property.price)}</Text>
              </View>
              {Object.entries(property.default_charges || {}).map(([key, value]: [string, any]) => (
                value > 0 && (
                  <View key={key} className="flex-row justify-between p-3 border-b border-black/10">
                    <Text className="text-black capitalize text-xs">{key.replace('_', ' ')}</Text>
                    <Text className="text-black/60 text-xs">{formatCurrency(value)}</Text>
                  </View>
                )
              ))}
            </View>
          </View>

          {/* Custom Terms */}
          {property.custom_value_properties?.length > 0 && (
            <View className="mb-8">
              <View className="flex-row items-center mb-3 pb-2 border-b border-black/10">
                <ScrollText size={16} color="#000" />
                <Text className="font-bold text-black ml-2">4. SPECIFIC TERMS</Text>
              </View>
              <View className="gap-y-2">
                {property.custom_value_properties.map((term: any, index: number) => (
                  <View key={index} className="bg-black/5 p-3 rounded border-l-4 border-[#10B981]">
                    <Text className="text-black/60 text-[10px] uppercase font-bold mb-1 tracking-widest">{term.condition}</Text>
                    <Text className="text-black text-xs font-medium">{term.value}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Signatures */}
          <View className="mt-8 pt-8 border-t border-black/10 flex-row justify-between">
            <View className="flex-1 items-center mr-4">
              <View className="w-full border-b border-black mb-2 h-10"></View>
              <Text className="text-black/60 text-[8px] uppercase font-bold tracking-widest">Landlord</Text>
            </View>
            <View className="flex-1 items-center ml-4">
              <View className="w-full border-b border-black mb-2 h-10"></View>
              <Text className="text-black/60 text-[8px] uppercase font-bold tracking-widest">Tenant</Text>
            </View>
          </View>

        </View>
      </ScrollView>
    </View>
  );
}
