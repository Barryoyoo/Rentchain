import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Image, Share } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { tenantsAPI, propertiesAPI } from '../../../../services/api';
import { useAppTheme } from '../../../../contexts/ThemeContext';
import { CacheService } from '../../../../services/cache';
import { AppHaptics } from '../../../../utils/haptics';
import { ArrowLeft, Printer, MapPin, User, Calendar, ScrollText } from 'lucide-react-native';

export default function LeaseAgreementScreen() {
  const { id } = useLocalSearchParams();
  const { isDark } = useAppTheme();
  const [tenant, setTenant] = useState<any>(null);
  const [property, setProperty] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const leaseCacheKey = typeof id === 'string' ? id : 'current_lease';

  const fetchData = async () => {
    try {
      setLoading(true);

      // Check cache first
      const cached = await CacheService.lease.get(leaseCacheKey);
      if (cached?.tenant && cached?.property) {
        setTenant(cached.tenant);
        setProperty(cached.property);
        setLoading(false);
      }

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

      await CacheService.lease.set(leaseCacheKey, {
        tenant: tenantData,
        property: pRes.data,
      });
    } catch (err) {
      const cached = await CacheService.lease.get(leaseCacheKey);
      if (cached?.tenant && cached?.property) {
        setTenant(cached.tenant);
        setProperty(cached.property);
      } else {
        Alert.alert('Notice', 'Failed to load lease details');
      }
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `KES ${amount?.toLocaleString() || 0}`;
  };

  const handlePrintOrShare = async () => {
    if (!tenant || !property) return;
    const leaseSummary = `================================================
TENNA VERIFIED LEASE AGREEMENT
================================================
Tenant: ${tenant.name}
Phone: ${tenant.phone_number || 'N/A'}
National ID / Passport: ${tenant.id_number || 'Verified'}
Property: ${property.title}
Location: ${property.location}
Unit: Room / Unit ${tenant.room_number || '1'}
Monthly Rent: ${formatCurrency(property.price)}
Deposit: ${formatCurrency(property.deposit || property.price)}
Start Date: ${new Date(tenant.lease_start || Date.now()).toLocaleDateString()}
Title Deed Ref: ${property.title_deed_number || 'Verified on Tenna'}
================================================
Signed & Registered under Tenna Smart Tenancy`;

    try {
      AppHaptics.selection();
      await Share.share({
        title: `Lease Agreement - ${tenant.name} - Unit ${tenant.room_number}`,
        message: leaseSummary,
      });
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
        <ActivityIndicator size="large" color="#1E3A2F" />
      </View>
    );
  }

  if (!tenant || !property) {
    return (
      <View className={`flex-1 items-center justify-center px-4 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
        <Text className={`text-center text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Lease document not found.</Text>
      </View>
    );
  }

  return (
    <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
      {/* Header Bar */}
      <View className={`flex-row items-center justify-between px-5 pt-6 pb-3 border-b ${
        isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
      }`}>
        <View className="flex-row items-center">
          <TouchableOpacity onPress={() => router.back()} className="mr-3 p-1">
            <ArrowLeft size={20} color={isDark ? "#F0F5F2" : "#121614"} />
          </TouchableOpacity>
          <Text className={`text-lg font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>Lease Agreement</Text>
        </View>
        <TouchableOpacity 
          onPress={handlePrintOrShare}
          className="bg-[#1E3A2F] border border-[#2D5A47] px-3.5 py-1.5 rounded-xl flex-row items-center"
        >
          <Printer size={14} color="#F0F5F2" />
          <Text className="text-[#F0F5F2] font-semibold ml-1.5 text-xs">Share / Print</Text>
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 p-4" contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <View className="bg-white p-6 rounded-2xl border border-[#E2E8E4] relative overflow-hidden shadow-sm">
          {/* Prominent Ownership Watermark */}
          <View 
            pointerEvents="none" 
            style={{ 
              position: 'absolute', 
              top: 0, 
              left: 0, 
              right: 0, 
              bottom: 0, 
              alignItems: 'center', 
              justifyContent: 'center',
              zIndex: 1
            }}
          >
            <Image 
              source={require('@/assets/images/logo.png')} 
              style={{ width: 280, height: 280, opacity: 0.16 }}
              resizeMode="contain" 
            />
          </View>

          {/* Document Header */}
          <View className="items-center mb-6 border-b pb-5 border-[#E2E8E4]">
            <View className="h-10 w-40 mb-3 items-center justify-center">
              <Image 
                source={require('@/assets/images/logo-banner.png')} 
                className="h-full w-full"
                resizeMode="contain" 
              />
            </View>
            <Text className="text-base font-bold text-[#121614] text-center tracking-tight">
              RESIDENTIAL LEASE AGREEMENT
            </Text>
            <Text className="text-[#637069] text-[10px] mt-0.5 tracking-wider uppercase font-medium">
              Verified Tenancy Record
            </Text>
          </View>

          <View className="flex-row justify-between mb-6">
            <View>
              <Text className="text-[#8C9B93] text-[9px] uppercase font-bold tracking-wider">Document Type</Text>
              <Text className="text-[#121614] text-xs font-semibold">Standard Tenancy Lease</Text>
            </View>
            <View className="items-end">
              <Text className="text-[#8C9B93] text-[9px] uppercase font-bold tracking-wider">Execution Date</Text>
              <Text className="text-[#121614] text-xs font-semibold">{new Date(tenant.created_at).toLocaleDateString()}</Text>
            </View>
          </View>

          {/* Parties */}
          <View className="mb-6">
            <View className="flex-row items-center mb-2.5 pb-1.5 border-b border-[#EEF2EF]">
              <User size={14} color="#1E3A2F" />
              <Text className="font-bold text-xs text-[#121614] ml-1.5">1. THE PARTIES</Text>
            </View>
            <View className="gap-y-3">
              <View>
                <Text className="text-[#8C9B93] text-[9px] uppercase font-bold">Landlord / Owner</Text>
                <Text className="text-[#121614] font-bold text-sm">{property.owner_name}</Text>
                <Text className="text-[#637069] text-xs">Tenna Properties Management</Text>
              </View>
              <View>
                <Text className="text-[#8C9B93] text-[9px] uppercase font-bold">Tenant</Text>
                <Text className="text-[#121614] font-bold text-sm">{tenant.name}</Text>
                <Text className="text-[#637069] text-xs">ID Number: {tenant.id_number || 'N/A'}</Text>
              </View>
            </View>
          </View>

          {/* Premise */}
          <View className="mb-6">
            <View className="flex-row items-center mb-2.5 pb-1.5 border-b border-[#EEF2EF]">
              <MapPin size={14} color="#1E3A2F" />
              <Text className="font-bold text-xs text-[#121614] ml-1.5">2. THE PREMISE</Text>
            </View>
            <View className="bg-[#F7F9F7] p-3.5 rounded-xl border border-[#E2E8E4]">
              <Text className="font-bold text-[#121614] text-sm mb-0.5">{property.title}</Text>
              <Text className="text-[#637069] text-xs mb-2">{property.location}</Text>
              <View className="flex-row justify-between border-t border-[#E2E8E4] pt-2">
                <View>
                  <Text className="text-[#8C9B93] text-[9px] uppercase font-bold">Assigned Unit</Text>
                  <Text className="font-bold text-[#1E3A2F] text-sm">Unit {tenant.room_number || '1'}</Text>
                </View>
                <View className="items-end">
                  <Text className="text-[#8C9B93] text-[9px] uppercase font-bold">Property Type</Text>
                  <Text className="text-[#121614] text-xs capitalize font-medium">{property.property_type}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Charges */}
          <View className="mb-6">
            <View className="flex-row items-center mb-2.5 pb-1.5 border-b border-[#EEF2EF]">
              <Calendar size={14} color="#1E3A2F" />
              <Text className="font-bold text-xs text-[#121614] ml-1.5">3. PAYMENTS & CHARGES</Text>
            </View>
            <View className="border border-[#E2E8E4] rounded-xl overflow-hidden">
              <View className="flex-row justify-between bg-[#1E3A2F] p-2.5">
                <Text className="text-[#F0F5F2] text-[10px] uppercase font-bold">Charge Description</Text>
                <Text className="text-[#F0F5F2] text-[10px] uppercase font-bold">Monthly Amount</Text>
              </View>
              <View className="flex-row justify-between p-2.5 border-b border-[#EEF2EF]">
                <Text className="text-[#121614] text-xs font-medium">Base Rent</Text>
                <Text className="text-[#1E3A2F] text-xs font-bold">{formatCurrency(property.price)}</Text>
              </View>
              {Object.entries(property.default_charges || {}).map(([key, value]: [string, any]) => (
                value > 0 && (
                  <View key={key} className="flex-row justify-between p-2.5 border-b border-[#EEF2EF]">
                    <Text className="text-[#4A5750] capitalize text-xs">{key.replace('_', ' ')}</Text>
                    <Text className="text-[#637069] text-xs">{formatCurrency(value)}</Text>
                  </View>
                )
              ))}
            </View>
          </View>

          {/* Custom Terms */}
          {Array.isArray(property?.custom_value_properties) && property.custom_value_properties.length > 0 && (
            <View className="mb-6">
              <View className="flex-row items-center mb-2.5 pb-1.5 border-b border-[#EEF2EF]">
                <ScrollText size={14} color="#1E3A2F" />
                <Text className="font-bold text-xs text-[#121614] ml-1.5">4. SPECIFIC CONDITIONS</Text>
              </View>
              <View className="gap-y-2">
                {property.custom_value_properties.map((term: any, index: number) => (
                  <View key={index} className="bg-[#F7F9F7] p-2.5 rounded-lg border-l-2 border-[#1E3A2F]">
                    <Text className="text-[#8C9B93] text-[9px] uppercase font-bold mb-0.5">{term.condition}</Text>
                    <Text className="text-[#121614] text-xs font-medium">{term.value}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Signatures */}
          <View className="mt-6 pt-6 border-t border-[#E2E8E4] flex-row justify-between">
            <View className="flex-1 items-center mr-4">
              <View className="w-full border-b border-[#121614] mb-1.5 h-8"></View>
              <Text className="text-[#8C9B93] text-[8px] uppercase font-bold tracking-wider">Landlord Signature</Text>
            </View>
            <View className="flex-1 items-center ml-4">
              <View className="w-full border-b border-[#121614] mb-1.5 h-8"></View>
              <Text className="text-[#8C9B93] text-[8px] uppercase font-bold tracking-wider">Tenant Signature</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
