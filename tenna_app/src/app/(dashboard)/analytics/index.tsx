import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { analyticsAPI, propertiesAPI } from '../../../services/api';
import { DollarSign, Building2, Users, LineChart as ChartLine, TrendingUp, TrendingDown } from 'lucide-react-native';

export default function AnalyticsScreen() {
  const { user } = useAuth();
  const { isDark } = useAppTheme();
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
      const rawProps = propertiesRes?.data;
      const pList = Array.isArray(rawProps) ? rawProps : (Array.isArray(rawProps?.data) ? rawProps.data : (Array.isArray(rawProps?.properties) ? rawProps.properties : []));
      setDashboardData(dashboardRes.data);
      setProperties(pList);
      if (pList.length > 0) {
        setSelectedProperty(pList[0].property_id);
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
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  const overview = dashboardData?.overview || {};

  return (
    <ScrollView 
      className={`flex-1 px-4 pt-6 ${isDark ? 'bg-black' : 'bg-neutral-50'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
    >
      <View className="mb-6">
        <Text className={`text-3xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
          Analytics
        </Text>
        <Text className={`${isDark ? 'text-white/60' : 'text-neutral-500'} mt-1 text-sm`}>
          Financial & occupancy metrics
        </Text>
      </View>

      {/* Overview Grid */}
      <View className="flex-row flex-wrap justify-between gap-y-4 mb-6">
        <View className={`w-[48%] border rounded-3xl p-4 shadow-sm ${
          isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
        }`}>
          <Text className={`text-[10px] uppercase font-bold tracking-widest ${
            isDark ? 'text-white/50' : 'text-neutral-500'
          }`}>Total Revenue</Text>
          <Text className="text-xl font-black text-emerald-500 mt-1">
            {formatCurrency(overview.total_collected)}
          </Text>
        </View>

        <View className={`w-[48%] border rounded-3xl p-4 shadow-sm ${
          isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
        }`}>
          <Text className={`text-[10px] uppercase font-bold tracking-widest ${
            isDark ? 'text-white/50' : 'text-neutral-500'
          }`}>Expected Rent</Text>
          <Text className={`text-xl font-black mt-1 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            {formatCurrency(overview.total_rent_roll)}
          </Text>
        </View>

        <View className={`w-[48%] border rounded-3xl p-4 shadow-sm ${
          isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
        }`}>
          <Text className={`text-[10px] uppercase font-bold tracking-widest ${
            isDark ? 'text-white/50' : 'text-neutral-500'
          }`}>Occupancy Rate</Text>
          <Text className="text-xl font-black text-emerald-500 mt-1">
            {overview.occupancy_rate || 0}%
          </Text>
        </View>

        <View className={`w-[48%] border rounded-3xl p-4 shadow-sm ${
          isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
        }`}>
          <Text className={`text-[10px] uppercase font-bold tracking-widest ${
            isDark ? 'text-white/50' : 'text-neutral-500'
          }`}>Active Units</Text>
          <Text className={`text-xl font-black mt-1 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            {overview.total_units || 0}
          </Text>
        </View>
      </View>

      {/* Property Selector */}
      {Array.isArray(properties) && properties.length > 0 && (
        <View className="mb-6">
          <Text className={`text-lg font-black mb-3 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Property Performance
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2 py-1">
            {(Array.isArray(properties) ? properties : []).map((p) => {
              const isSelected = selectedProperty === p.property_id;
              return (
                <TouchableOpacity
                  key={p.property_id}
                  onPress={() => setSelectedProperty(p.property_id)}
                  className={`px-4 py-2.5 rounded-2xl border ${
                    isSelected
                      ? 'bg-emerald-600 border-emerald-400'
                      : isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
                  }`}
                >
                  <Text className={`text-xs font-bold ${
                    isSelected ? 'text-white' : isDark ? 'text-white/70' : 'text-neutral-700'
                  }`}>
                    {p.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Property Specific Stats */}
      {propertyAnalytics && (
        <View className={`border rounded-3xl p-5 shadow-lg ${
          isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
        }`}>
          <Text className={`font-black text-lg mb-4 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Performance Breakdown
          </Text>

          <View className="gap-y-3">
            <View className={`flex-row justify-between p-3 rounded-xl ${isDark ? 'bg-white/5' : 'bg-neutral-50'}`}>
              <Text className={`text-xs ${isDark ? 'text-white/70' : 'text-neutral-600'}`}>Rental Yield</Text>
              <Text className="text-emerald-500 font-bold text-xs">{propertyAnalytics.rental_yield}%</Text>
            </View>
            <View className={`flex-row justify-between p-3 rounded-xl ${isDark ? 'bg-white/5' : 'bg-neutral-50'}`}>
              <Text className={`text-xs ${isDark ? 'text-white/70' : 'text-neutral-600'}`}>Demand Index</Text>
              <Text className={`font-bold text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                {propertyAnalytics.demand_index}/100
              </Text>
            </View>
            <View className={`flex-row justify-between p-3 rounded-xl ${isDark ? 'bg-white/5' : 'bg-neutral-50'}`}>
              <Text className={`text-xs ${isDark ? 'text-white/70' : 'text-neutral-600'}`}>Average Stay Duration</Text>
              <Text className={`font-bold text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                {propertyAnalytics.avg_stay_duration || '12 months'}
              </Text>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
}
