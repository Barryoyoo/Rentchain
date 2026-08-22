import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { router, useRootNavigationState } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { analyticsAPI } from '../../services/api';
import { Building2, Users, DollarSign, TrendingUp, AlertTriangle, Clock, ShieldCheck, ChevronRight } from 'lucide-react-native';
import { useAppTheme } from '../../contexts/ThemeContext';

export default function DashboardScreen() {
  const { user, isAuthenticated, loading: authLoading, isAdmin, isAgent, isTenant } = useAuth();
  const { isDark } = useAppTheme();
  const navigationState = useRootNavigationState();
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
    if (!navigationState?.key) return;
    if (!authLoading && !isAuthenticated) {
      router.replace('/(auth)/login');
    }
  }, [navigationState?.key, isAuthenticated, authLoading]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAnalytics();
      const interval = setInterval(fetchAnalytics, 30000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount || 0);
  };

  if (!authLoading && !isAuthenticated) {
    return null;
  }

  if (loading || authLoading) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  const overview = analytics?.overview || {};

  return (
    <ScrollView 
      className={`flex-1 px-4 pt-6 ${isDark ? 'bg-black' : 'bg-neutral-50'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
    >
      {/* Header */}
      <View className="mb-6 flex-row justify-between items-center">
        <View>
          <Text className={`text-3xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Welcome back, {user?.name?.split(' ')[0]}
          </Text>
          <Text className={`${isDark ? 'text-white/60' : 'text-neutral-500'} mt-1 text-sm`}>
            Here's what's happening today.
          </Text>
        </View>
      </View>

      {/* Stats Grid */}
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {isTenant ? (
          <>
            <View className={`w-[48%] border rounded-3xl p-5 shadow-md ${
              isDark ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-200'
            }`}>
              <Text className={`text-xs font-bold uppercase tracking-widest ${
                isDark ? 'text-emerald-400' : 'text-emerald-700'
              }`}>Monthly Rent</Text>
              <Text className={`text-2xl font-black mt-2 ${
                isDark ? 'text-white' : 'text-neutral-900'
              }`}>{formatCurrency(overview.current_rent_due)}</Text>
              <View className="absolute right-4 top-4 w-8 h-8 bg-emerald-500/20 rounded-full items-center justify-center">
                <DollarSign size={16} color="#10B981" />
              </View>
            </View>

            <View className={`w-[48%] border rounded-3xl p-5 shadow-md ${
              isDark ? 'bg-red-500/10 border-red-500/20' : 'bg-red-50 border-red-200'
            }`}>
              <Text className="text-xs font-bold uppercase tracking-widest text-red-500">Arrears</Text>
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
              className={`w-[48%] border rounded-3xl p-5 shadow-md ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <Text className={`text-xs font-bold uppercase tracking-wider ${
                isDark ? 'text-white/60' : 'text-neutral-500'
              }`}>Properties</Text>
              <Text className={`text-3xl font-black mt-1 ${
                isDark ? 'text-white' : 'text-neutral-900'
              }`}>{overview.total_properties || 0}</Text>
              <View className="absolute right-4 top-4 w-10 h-10 bg-emerald-500/15 rounded-full items-center justify-center">
                <Building2 size={20} color="#10B981" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/tenants')}
              className={`w-[48%] border rounded-3xl p-5 shadow-md ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <Text className={`text-xs font-bold uppercase tracking-wider ${
                isDark ? 'text-white/60' : 'text-neutral-500'
              }`}>Tenants</Text>
              <Text className={`text-3xl font-black mt-1 ${
                isDark ? 'text-white' : 'text-neutral-900'
              }`}>{overview.total_tenants || 0}</Text>
              <View className="absolute right-4 top-4 w-10 h-10 bg-emerald-500/15 rounded-full items-center justify-center">
                <Users size={20} color="#10B981" />
              </View>
            </TouchableOpacity>

            <View className={`w-full mt-2 border rounded-3xl p-5 flex-row items-center justify-between shadow-md ${
              isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
            }`}>
              <View>
                <Text className={`text-xs font-bold uppercase tracking-wider ${
                  isDark ? 'text-white/60' : 'text-neutral-500'
                }`}>Total Revenue</Text>
                <Text className="text-3xl font-black text-emerald-500 mt-1">{formatCurrency(overview.total_revenue)}</Text>
              </View>
              <View className="w-12 h-12 bg-emerald-500/15 rounded-2xl items-center justify-center">
                <TrendingUp size={24} color="#10B981" />
              </View>
            </View>
          </>
        )}
      </View>

      {/* Quick Actions Menu */}
      <View className="mt-8">
        <Text className={`text-xl font-black mb-4 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
          Quick Actions
        </Text>
        
        {isTenant ? (
          <>
            <TouchableOpacity className={`flex-row items-center border rounded-3xl p-4 mb-3 shadow-sm ${
              isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
            }`}>
              <View className="w-10 h-10 bg-emerald-500/15 rounded-xl items-center justify-center mr-4">
                <DollarSign size={20} color="#10B981" />
              </View>
              <View className="flex-1">
                <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>Pay My Rent</Text>
                <Text className={`text-xs ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>Quick M-Pesa / Bank Transfer</Text>
              </View>
              <ChevronRight size={20} color={isDark ? "#ffffff50" : "#94a3b8"} />
            </TouchableOpacity>
            
            <TouchableOpacity className={`flex-row items-center border rounded-3xl p-4 mb-3 shadow-sm ${
              isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
            }`}>
              <View className="w-10 h-10 bg-yellow-500/20 rounded-xl items-center justify-center mr-4">
                <AlertTriangle size={20} color="#eab308" />
              </View>
              <View className="flex-1">
                <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>Service Request</Text>
                <Text className={`text-xs ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>Report repair or maintenance</Text>
              </View>
              <ChevronRight size={20} color={isDark ? "#ffffff50" : "#94a3b8"} />
            </TouchableOpacity>
          </>
        ) : user?.role === 'superadmin' ? (
          <>
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/superadmin-companies')}
              className={`flex-row items-center border rounded-3xl p-4 mb-3 shadow-sm ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className="w-10 h-10 bg-blue-500/20 rounded-xl items-center justify-center mr-4">
                <Building2 size={20} color="#3b82f6" />
              </View>
              <View className="flex-1">
                <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>Manage Agencies</Text>
                <Text className={`text-xs ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>Approve and freeze companies</Text>
              </View>
              <ChevronRight size={20} color={isDark ? "#ffffff50" : "#94a3b8"} />
            </TouchableOpacity>
            
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/superadmin-billing')}
              className={`flex-row items-center border rounded-3xl p-4 mb-3 shadow-sm ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className="w-10 h-10 bg-emerald-500/20 rounded-xl items-center justify-center mr-4">
                <DollarSign size={20} color="#10B981" />
              </View>
              <View className="flex-1">
                <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>Platform Billing</Text>
                <Text className={`text-xs ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>Track revenue and send invoices</Text>
              </View>
              <ChevronRight size={20} color={isDark ? "#ffffff50" : "#94a3b8"} />
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/properties')}
              className={`flex-row items-center border rounded-3xl p-4 mb-3 shadow-sm ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className="w-10 h-10 bg-emerald-500/20 rounded-xl items-center justify-center mr-4">
                <Building2 size={20} color="#10B981" />
              </View>
              <View className="flex-1">
                <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>Add New Property</Text>
                <Text className={`text-xs ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>List a property for rent or sale</Text>
              </View>
              <ChevronRight size={20} color={isDark ? "#ffffff50" : "#94a3b8"} />
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/tenants')}
              className={`flex-row items-center border rounded-3xl p-4 mb-3 shadow-sm ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className={`w-10 h-10 rounded-xl items-center justify-center mr-4 ${
                isDark ? 'bg-white/10' : 'bg-neutral-100'
              }`}>
                <Users size={20} color={isDark ? "#fff" : "#121614"} />
              </View>
              <View className="flex-1">
                <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>Add New Tenant</Text>
                <Text className={`text-xs ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>Register a tenant for a property</Text>
              </View>
              <ChevronRight size={20} color={isDark ? "#ffffff50" : "#94a3b8"} />
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}
