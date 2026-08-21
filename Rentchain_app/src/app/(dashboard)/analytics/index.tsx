import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { analyticsAPI, propertiesAPI } from '../../../services/api';
import { DollarSign, Building2, Users, LineChart as ChartLine, TrendingUp, TrendingDown } from 'lucide-react-native';

export default function AnalyticsScreen() {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [properties, setProperties] = useState<any[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<string>('');
  const [propertyAnalytics, setPropertyAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedProperty) {
      fetchPropertyAnalytics(selectedProperty);
    }
  }, [selectedProperty]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [dashboardRes, propertiesRes] = await Promise.all([
        analyticsAPI.getDashboard(),
        propertiesAPI.getAll({}),
      ]);
      setDashboardData(dashboardRes.data);
      setProperties(propertiesRes.data);
      if (propertiesRes.data.length > 0) {
        setSelectedProperty(propertiesRes.data[0].property_id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPropertyAnalytics = async (propertyId: string) => {
    try {
      const response = await analyticsAPI.getPropertyAnalytics(propertyId);
      setPropertyAnalytics(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const formatCurrency = (amount: number) => {
    return `KES ${amount?.toLocaleString() || 0}`;
  };

  if (loading) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <ActivityIndicator size="large" color="#1E3A2F" />
      </View>
    );
  }

  const overview = dashboardData?.overview || {};

  return (
    <ScrollView className="flex-1 bg-black px-4 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="mb-6">
        <Text className="text-3xl font-bold text-white">Analytics</Text>
        <Text className="text-white/60 mt-1">Market insights & performance</Text>
      </View>

      <View className="flex-row flex-wrap justify-between">
        <View className="w-[48%] bg-white/5 border border-white/10 p-4 rounded-2xl mb-4">
          <View className="flex-row justify-between items-start mb-2">
            <Text className="text-white/60 text-xs font-bold uppercase tracking-widest">Revenue</Text>
            <View className="bg-[#1E3A2F]/20 p-1.5 rounded-lg">
              <DollarSign size={14} color="#1E3A2F" />
            </View>
          </View>
          <Text className="text-xl font-bold text-white">{formatCurrency(overview.total_revenue || 0)}</Text>
        </View>

        <View className="w-[48%] bg-white/5 border border-white/10 p-4 rounded-2xl mb-4">
          <View className="flex-row justify-between items-start mb-2">
            <Text className="text-white/60 text-xs font-bold uppercase tracking-widest">Properties</Text>
            <View className="bg-blue-500/20 p-1.5 rounded-lg">
              <Building2 size={14} color="#3b82f6" />
            </View>
          </View>
          <Text className="text-xl font-bold text-white">{overview.total_properties || 0}</Text>
          <Text className="text-[#1E3A2F] text-[10px] mt-1">{overview.verified_properties || 0} verified</Text>
        </View>

        <View className="w-[48%] bg-white/5 border border-white/10 p-4 rounded-2xl mb-4">
          <View className="flex-row justify-between items-start mb-2">
            <Text className="text-white/60 text-xs font-bold uppercase tracking-widest">Tenants</Text>
            <View className="bg-purple-500/20 p-1.5 rounded-lg">
              <Users size={14} color="#a855f7" />
            </View>
          </View>
          <Text className="text-xl font-bold text-white">{overview.total_tenants || 0}</Text>
        </View>

        <View className="w-[48%] bg-white/5 border border-white/10 p-4 rounded-2xl mb-4">
          <View className="flex-row justify-between items-start mb-2">
            <Text className="text-white/60 text-xs font-bold uppercase tracking-widest">Transactions</Text>
            <View className="bg-yellow-500/20 p-1.5 rounded-lg">
              <ChartLine size={14} color="#eab308" />
            </View>
          </View>
          <Text className="text-xl font-bold text-white">{overview.total_transactions || 0}</Text>
        </View>
      </View>

      <Text className="text-xl font-bold text-white mb-4 mt-4">Property Analytics</Text>

      {propertyAnalytics && (
        <View className="bg-[#1E3A2F]/10 border border-[#1E3A2F]/20 p-4 rounded-2xl mb-6">
          <View className="flex-row justify-between mb-6">
            <View className="flex-1">
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Rental Yield</Text>
              <View className="flex-row items-center">
                <Text className="text-2xl font-bold text-white">{propertyAnalytics.rental_yield}%</Text>
                {propertyAnalytics.rental_yield > 5 ? (
                  <TrendingUp size={16} color="#1E3A2F" className="ml-2" />
                ) : (
                  <TrendingDown size={16} color="#ef4444" className="ml-2" />
                )}
              </View>
              <Text className="text-white/40 text-[10px] mt-1">Annual ROI</Text>
            </View>

            <View className="flex-1 items-end">
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Demand Index</Text>
              <View className="flex-row items-center">
                <Text className="text-2xl font-bold text-white">{propertyAnalytics.demand_index}</Text>
                <Text className="text-white/40 text-xs ml-1">/ 100</Text>
              </View>
              <View className="w-full bg-black/40 h-1.5 rounded-full mt-2">
                <View className="bg-[#1E3A2F] h-1.5 rounded-full" style={{ width: `${propertyAnalytics.demand_index}%` }} />
              </View>
            </View>
          </View>

          <View className="bg-black/20 p-4 rounded-xl">
            <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Total Revenue</Text>
            <Text className="text-2xl font-bold text-white">{formatCurrency(propertyAnalytics.total_revenue || 0)}</Text>
            <Text className="text-[#1E3A2F] text-xs font-bold mt-1">{propertyAnalytics.transaction_count || 0} transactions</Text>
          </View>
        </View>
      )}

    </ScrollView>
  );
}
