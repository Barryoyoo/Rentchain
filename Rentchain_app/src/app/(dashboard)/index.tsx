import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { analyticsAPI } from '../../services/api';
import { Building2, Users, DollarSign, TrendingUp, AlertTriangle, Clock, ShieldCheck, ChevronRight } from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const { user, isAdmin, isAgent, isTenant } = useAuth();
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      const response = await analyticsAPI.getDashboard();
      setAnalytics(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount || 0);
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-black">
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  const overview = analytics?.overview || {};

  return (
    <ScrollView className="flex-1 bg-black px-4 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Header */}
      <View className="mb-6 flex-row justify-between items-center">
        <View>
          <Text className="text-3xl font-bold text-white">
            Welcome back, {user?.name?.split(' ')[0]}
          </Text>
          <Text className="text-white/60 mt-1">
            Here's what's happening today.
          </Text>
        </View>
      </View>

      {/* Stats Grid */}
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {isTenant ? (
          <>
            <View className="w-[48%] bg-[#10b981]/10 border border-[#10b981]/20 rounded-2xl p-4">
              <Text className="text-xs font-bold uppercase tracking-widest text-white/70">Monthly Rent</Text>
              <Text className="text-2xl font-black text-white mt-2">{formatCurrency(overview.current_rent_due)}</Text>
              <View className="absolute right-4 top-4 w-8 h-8 bg-[#10b981]/20 rounded-full items-center justify-center">
                <DollarSign size={16} color="#10b981" />
              </View>
            </View>

            <View className="w-[48%] bg-red-500/10 border border-red-500/20 rounded-2xl p-4">
              <Text className="text-xs font-bold uppercase tracking-widest text-red-500/80">Arrears</Text>
              <Text className="text-2xl font-black text-red-500 mt-2">{formatCurrency(overview.balance)}</Text>
              <View className="absolute right-4 top-4 w-8 h-8 bg-red-500/20 rounded-full items-center justify-center">
                <AlertTriangle size={16} color="#ef4444" />
              </View>
            </View>
          </>
        ) : (
          <>
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/properties')}
              className="w-[48%] bg-white/5 border border-white/10 rounded-2xl p-4"
            >
              <Text className="text-xs font-medium text-white/60">Properties</Text>
              <Text className="text-3xl font-bold text-white mt-1">{overview.total_properties || 0}</Text>
              <View className="absolute right-4 top-4 w-10 h-10 bg-[#10b981]/10 rounded-full items-center justify-center">
                <Building2 size={20} color="#10b981" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/tenants')}
              className="w-[48%] bg-white/5 border border-white/10 rounded-2xl p-4"
            >
              <Text className="text-xs font-medium text-white/60">Tenants</Text>
              <Text className="text-3xl font-bold text-white mt-1">{overview.total_tenants || 0}</Text>
              <View className="absolute right-4 top-4 w-10 h-10 bg-[#10b981]/10 rounded-full items-center justify-center">
                <Users size={20} color="#10b981" />
              </View>
            </TouchableOpacity>

            <View className="w-full mt-2 bg-white/5 border border-white/10 rounded-2xl p-4 flex-row items-center justify-between">
              <View>
                <Text className="text-xs font-medium text-white/60">Total Revenue</Text>
                <Text className="text-3xl font-bold text-[#10b981] mt-1">{formatCurrency(overview.total_revenue)}</Text>
              </View>
              <View className="w-12 h-12 bg-[#10b981]/10 rounded-full items-center justify-center">
                <TrendingUp size={24} color="#10b981" />
              </View>
            </View>
          </>
        )}
      </View>

      {/* Quick Actions Menu */}
      <View className="mt-8">
        <Text className="text-lg font-bold text-white mb-4">Quick Actions</Text>
        
        {isTenant ? (
          <>
            <TouchableOpacity className="flex-row items-center bg-white/5 border border-white/10 rounded-2xl p-4 mb-3">
              <View className="w-10 h-10 bg-[#10b981]/20 rounded-full items-center justify-center mr-4">
                <DollarSign size={20} color="#10b981" />
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">Pay My Rent</Text>
                <Text className="text-white/50 text-xs">Quick M-Pesa / Bank Transfer</Text>
              </View>
              <ChevronRight size={20} color="#ffffff50" />
            </TouchableOpacity>
            
            <TouchableOpacity className="flex-row items-center bg-white/5 border border-white/10 rounded-2xl p-4 mb-3">
              <View className="w-10 h-10 bg-yellow-500/20 rounded-full items-center justify-center mr-4">
                <AlertTriangle size={20} color="#eab308" />
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">Service Request</Text>
                <Text className="text-white/50 text-xs">Report repair or maintenance</Text>
              </View>
              <ChevronRight size={20} color="#ffffff50" />
            </TouchableOpacity>
          </>
        ) : user?.role === 'superadmin' ? (
          <>
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/superadmin-companies')}
              className="flex-row items-center bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 mb-3"
            >
              <View className="w-10 h-10 bg-blue-500/20 rounded-full items-center justify-center mr-4">
                <Building2 size={20} color="#3b82f6" />
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">Manage Agencies</Text>
                <Text className="text-white/50 text-xs">Approve and freeze companies</Text>
              </View>
              <ChevronRight size={20} color="#ffffff50" />
            </TouchableOpacity>
            
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/superadmin-billing')}
              className="flex-row items-center bg-[#10b981]/10 border border-[#10b981]/20 rounded-2xl p-4 mb-3"
            >
              <View className="w-10 h-10 bg-[#10b981]/20 rounded-full items-center justify-center mr-4">
                <DollarSign size={20} color="#10b981" />
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">Platform Billing</Text>
                <Text className="text-white/50 text-xs">Track revenue and send invoices</Text>
              </View>
              <ChevronRight size={20} color="#ffffff50" />
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/properties')}
              className="flex-row items-center bg-[#10b981]/10 border border-[#10b981]/20 rounded-2xl p-4 mb-3"
            >
              <View className="w-10 h-10 bg-[#10b981]/20 rounded-full items-center justify-center mr-4">
                <Building2 size={20} color="#10b981" />
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">Add New Property</Text>
                <Text className="text-white/50 text-xs">List a property for rent or sale</Text>
              </View>
              <ChevronRight size={20} color="#ffffff50" />
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/tenants')}
              className="flex-row items-center bg-white/5 border border-white/10 rounded-2xl p-4 mb-3"
            >
              <View className="w-10 h-10 bg-white/10 rounded-full items-center justify-center mr-4">
                <Users size={20} color="#fff" />
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">Add New Tenant</Text>
                <Text className="text-white/50 text-xs">Register a tenant for a property</Text>
              </View>
              <ChevronRight size={20} color="#ffffff50" />
            </TouchableOpacity>
          </>
        )}
      </View>

    </ScrollView>
  );
}
