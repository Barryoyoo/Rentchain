import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity, RefreshControl, Platform } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { publicAPI } from '../services/api';
import { PropertyCard } from '../components/ui/PropertyCard';
import { BrandLogo } from '../components/ui/BrandLogo';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { StatusBar } from 'expo-status-bar';

export default function Index() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchProperties = async () => {
    try {
      const response = await publicAPI.getProperties({});
      setProperties(response.data);
    } catch (error) {
      console.error('Failed to fetch public properties:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      fetchProperties();
    }
  }, [isAuthenticated]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProperties();
  };

  if (authLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-black">
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  if (isAuthenticated) {
    return <Redirect href="/(dashboard)" />;
  }

  return (
    <View className="flex-1 bg-[#050a0f]">
      <StatusBar style="light" />
      {/* Header */}
      <View className="pt-14 pb-4 px-6 flex-row items-center justify-between border-b border-white/5 bg-black/40">
        <BrandLogo />
        <View className="flex-row items-center gap-x-4">
          <ThemeToggle />
          <TouchableOpacity 
            onPress={() => router.push('/(auth)/login')}
            className="bg-[#10b981] px-4 py-2 rounded-full"
          >
            <Text className="text-white font-bold">Login</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <FlatList
        data={properties}
        keyExtractor={(item) => item.property_id}
        contentContainerStyle={{ padding: 24, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />}
        ListHeaderComponent={() => (
          <View className="mb-8 items-center mt-4">
            <View className="bg-[#10b981]/20 px-4 py-1.5 rounded-full mb-6 border border-[#10b981]/30">
              <Text className="text-[#10b981] font-bold text-xs">Kenya's #1 Verified Property Platform</Text>
            </View>
            <Text className="text-white font-black text-4xl text-center leading-tight mb-4">
              Find Your{'\n'}
              <Text className="text-[#10b981]">Perfect Home</Text>{'\n'}
              in Kenya
            </Text>
            <Text className="text-white/60 text-center mb-8">
              Verified listings. Digital leases. M-Pesa payments.
            </Text>
            <Text className="text-white font-bold text-xl mb-4 self-start">Live Listings</Text>
          </View>
        )}
        ListEmptyComponent={() => (
          !loading ? (
            <View className="py-20 items-center justify-center border-2 border-dashed border-white/10 rounded-3xl">
              <Text className="text-white/50 mb-2">No listings yet</Text>
              <Text className="text-white/30 text-xs">Properties are being verified.</Text>
            </View>
          ) : null
        )}
        renderItem={({ item }) => (
          <PropertyCard property={item} />
        )}
      />
    </View>
  );
}
