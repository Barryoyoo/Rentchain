import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router, useRootNavigationState } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { analyticsAPI } from '../../services/api';
import { Building2, Users, DollarSign, TrendingUp, AlertTriangle, ChevronRight } from 'lucide-react-native';
import { useAppTheme } from '../../contexts/ThemeContext';
import { DashboardStatsSkeleton } from '../../components/ui/SkeletonSuite';
import { CacheService } from '../../services/cache';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { AppHaptics } from '../../utils/haptics';

export default function DashboardScreen() {
  const { user, isAuthenticated, loading: authLoading, isTenant } = useAuth();
  const { isDark } = useAppTheme();
  const navigationState = useRootNavigationState();
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  const fetchAnalytics = async () => {
    try {
      const response = await analyticsAPI.getDashboard();
      if (response.data) {
        setAnalytics(response.data);
        setIsOffline(false);
        await CacheService.dashboard.set(response.data);
      }
    } catch (err) {
      console.warn('Dashboard fetch failed, loading offline cache:', err);
      const cached = await CacheService.dashboard.get(2880);
      if (cached) {
        setAnalytics(cached);
        setIsOffline(true);
      }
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
      // 1. Instant load from offline cache
      CacheService.dashboard.get(2880).then((cached) => {
        if (cached && !analytics) {
          setAnalytics(cached);
          setLoading(false);
        }
      });

      // 2. Refresh from network
      fetchAnalytics();
      const interval = setInterval(fetchAnalytics, 60000);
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

  if (!analytics && (loading || authLoading)) {
    return (
      <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
        <DashboardStatsSkeleton />
      </View>
    );
  }

  const overview = analytics?.overview || {};

  return (
    <ScrollView 
      className={`flex-1 px-5 pt-5 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View className="mb-4">
        <Text className={`text-xl font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
          Welcome, {user?.name?.split(' ')[0]}
        </Text>
        <Text className={`text-xs mt-0.5 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
          Overview of platform activities and records.
        </Text>
      </View>

      <OfflineBanner visible={isOffline} onRetry={fetchAnalytics} />

      {/* Stats Grid */}
      <View className="flex-row flex-wrap justify-between gap-y-3">
        {isTenant ? (
          <>
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/rent' as any)}
              className={`w-[48%] border rounded-xl p-4 ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <Text className={`text-[10px] font-semibold uppercase tracking-wider ${
                isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
              }`}>Monthly Rent</Text>
              <Text className={`text-xl font-bold mt-1 ${
                isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
              }`}>{formatCurrency(overview.current_rent_due)}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/rent' as any)}
              className={`w-[48%] border rounded-xl p-4 ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <Text className="text-[10px] font-semibold uppercase tracking-wider text-red-400">Arrears</Text>
              <Text className="text-xl font-bold text-red-400 mt-1">{formatCurrency(overview.balance)}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/properties')}
              className={`w-[48%] border rounded-xl p-4 ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <View className="flex-row justify-between items-start">
                <Text className={`text-[10px] font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>Properties</Text>
                <Building2 size={16} color={isDark ? "#8C9B93" : "#637069"} />
              </View>
              <Text className={`text-2xl font-bold mt-2 ${
                isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
              }`}>{overview.total_properties || 0}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/tenants')}
              className={`w-[48%] border rounded-xl p-4 ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <View className="flex-row justify-between items-start">
                <Text className={`text-[10px] font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>Tenants</Text>
                <Users size={16} color={isDark ? "#8C9B93" : "#637069"} />
              </View>
              <Text className={`text-2xl font-bold mt-2 ${
                isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
              }`}>{overview.total_tenants || 0}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/transactions' as any)}
              className={`w-full border rounded-xl p-4 flex-row items-center justify-between ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <View>
                <Text className={`text-[10px] font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>Total Revenue</Text>
                <Text className={`text-2xl font-bold mt-1 ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                  {formatCurrency(overview.total_revenue)}
                </Text>
              </View>
              <View className={`w-10 h-10 rounded-xl items-center justify-center ${
                isDark ? 'bg-[#1E3A2F]/30' : 'bg-[#1E3A2F]/10'
              }`}>
                <TrendingUp size={18} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
              </View>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Quick Actions Menu */}
      <View className="mt-7">
        <Text className={`text-sm font-bold mb-3 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
          Management Actions
        </Text>
        
        {isTenant ? (
          <View className="gap-y-2">
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/rent' as any)}
              className={`flex-row items-center border rounded-xl p-3.5 ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <View className={`w-8 h-8 rounded-lg items-center justify-center mr-3 ${
                isDark ? 'bg-[#1E3A2F]/30' : 'bg-[#1E3A2F]/10'
              }`}>
                <DollarSign size={16} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
              </View>
              <View className="flex-1">
                <Text className={`font-semibold text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>Pay Rent</Text>
                <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>M-Pesa STK Push</Text>
              </View>
              <ChevronRight size={16} color={isDark ? "#5C6B63" : "#94A39B"} />
            </TouchableOpacity>
            
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/maintenance' as any)}
              className={`flex-row items-center border rounded-xl p-3.5 ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <View className={`w-8 h-8 rounded-lg items-center justify-center mr-3 ${
                isDark ? 'bg-[#1E2522]' : 'bg-[#F0F4F1]'
              }`}>
                <AlertTriangle size={16} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
              </View>
              <View className="flex-1">
                <Text className={`font-semibold text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>Service Request</Text>
                <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Maintenance reports</Text>
              </View>
              <ChevronRight size={16} color={isDark ? "#5C6B63" : "#94A39B"} />
            </TouchableOpacity>
          </View>
        ) : (
          <View className="gap-y-2">
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/properties')}
              className={`flex-row items-center border rounded-xl p-3.5 ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <View className={`w-8 h-8 rounded-lg items-center justify-center mr-3 ${
                isDark ? 'bg-[#1E3A2F]/30' : 'bg-[#1E3A2F]/10'
              }`}>
                <Building2 size={16} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
              </View>
              <View className="flex-1">
                <Text className={`font-semibold text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>Properties</Text>
                <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Manage listings and units</Text>
              </View>
              <ChevronRight size={16} color={isDark ? "#5C6B63" : "#94A39B"} />
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/tenants')}
              className={`flex-row items-center border rounded-xl p-3.5 ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <View className={`w-8 h-8 rounded-lg items-center justify-center mr-3 ${
                isDark ? 'bg-[#1E3A2F]/30' : 'bg-[#1E3A2F]/10'
              }`}>
                <Users size={16} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
              </View>
              <View className="flex-1">
                <Text className={`font-semibold text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>Tenants</Text>
                <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Manage tenant directory and scores</Text>
              </View>
              <ChevronRight size={16} color={isDark ? "#5C6B63" : "#94A39B"} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}
