import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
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
      <View className="flex-1 items-center justify-center bg-brand-cream dark:bg-brand-charcoal">
        <ActivityIndicator size="large" color="#1E3A2F" />
      </View>
    );
  }

  if (isAuthenticated) {
    return <Redirect href="/(dashboard)" />;
  }

  return (
    <View className="flex-1 bg-brand-cream dark:bg-brand-charcoal">
      <StatusBar style="auto" />
      {/* Header */}
      <View className="pt-14 pb-4 px-6 flex-row items-center justify-between border-b border-brand-borderLight dark:border-brand-borderDark bg-white/40 dark:bg-brand-cardDark/40">
        <BrandLogo />
        <View className="flex-row items-center gap-x-4">
          <ThemeToggle />
          <TouchableOpacity 
            onPress={() => router.push('/(auth)/login')}
            className="bg-brand-green px-5 py-2.5 rounded-xl border border-brand-greenLight/15"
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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1E3A2F" />}
        ListHeaderComponent={() => (
          <View className="mb-8 items-center mt-4">
            <View className="bg-brand-green/10 px-4 py-1.5 rounded-lg mb-6 border border-brand-green/25">
              <Text className="text-brand-green font-bold text-xs">Verified Property Directory</Text>
            </View>
            <Text className="text-brand-charcoal dark:text-brand-cream font-black text-4xl text-center leading-tight mb-4">
              Explore{'\n'}
              <Text className="text-brand-terracotta">Verified Listings</Text>{'\n'}
              and Stays
            </Text>
            <Text className="text-brand-charcoal/60 dark:text-brand-cream/60 text-center mb-8">
              Digital lease registrations, verified property files, and agreement stay books.
            </Text>
            <Text className="text-brand-charcoal dark:text-brand-cream font-bold text-xl mb-4 self-start">Active Registry</Text>
          </View>
        )}
        ListEmptyComponent={() => (
          !loading ? (
            <View className="py-20 items-center justify-center border-2 border-dashed border-brand-borderLight dark:border-brand-borderDark rounded-3xl">
              <Text className="text-brand-charcoal/50 dark:text-brand-cream/50 mb-2">No active listings</Text>
              <Text className="text-brand-charcoal/30 dark:text-brand-cream/30 text-xs">Properties are verified upon validation.</Text>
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
