import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Image, Dimensions, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { propertiesAPI, analyticsAPI, tenantsAPI, transactionsAPI } from '../../../services/api';
import { Property360Viewer } from '../../../components/ui/Property360Viewer';
import { 
  ArrowLeft, 
  MapPin, 
  BedDouble, 
  Bath, 
  Building2, 
  ShieldCheck, 
  Users, 
  Receipt, 
  Compass,
  Star,
  Layers,
  Plus
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams();
  const { isAdmin } = useAuth();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  
  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [show360, setShow360] = useState(false);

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
      setTenants(tenRes.data || []);
      setTransactions(txnRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `KES ${Number(amount || 0).toLocaleString()}`;
  };

  if (loading) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  if (!property) return null;

  return (
    <ScrollView 
      className={`flex-1 ${isDark ? 'bg-black' : 'bg-neutral-50'}`} 
      contentContainerStyle={{ paddingBottom: 120 }}
    >
      {/* Header Image or 360 Tour View */}
      <View className={`relative ${show360 ? 'pt-12 px-4' : 'h-72'}`}>
        {show360 ? (
          <Property360Viewer isDark={isDark} propertyTitle={property.title} />
        ) : (
          <View className={`w-full h-full relative ${isDark ? 'bg-neutral-800' : 'bg-neutral-200'}`}>
            {property.images?.[0] ? (
              <Image source={{ uri: property.images[0] }} className="w-full h-full" resizeMode="cover" />
            ) : (
              <View className="w-full h-full items-center justify-center">
                <Building2 size={64} color={isDark ? "#ffffff60" : "#94a3b8"} />
              </View>
            )}
            <View className="absolute inset-0 bg-black/40" />
          </View>
        )}

        {/* Back Button with Inset */}
        <View 
          style={{ top: Math.max(insets.top + 6, 20) }}
          className="absolute left-4 z-10 flex-row items-center gap-2"
        >
          <TouchableOpacity 
            className="w-10 h-10 bg-black/70 backdrop-blur-md rounded-full items-center justify-center border border-white/20"
            onPress={() => router.back()}
          >
            <ArrowLeft size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* 360 Toggle Pill */}
        <View 
          style={{ top: Math.max(insets.top + 6, 20) }}
          className="absolute right-4 z-10"
        >
          <TouchableOpacity 
            onPress={() => setShow360(!show360)}
            className={`flex-row items-center px-3.5 py-2 rounded-full border shadow-lg ${
              show360 
                ? 'bg-emerald-600 border-emerald-400' 
                : 'bg-black/70 border-white/20 backdrop-blur-md'
            }`}
          >
            <Compass size={14} color="#fff" />
            <Text className="text-white font-black text-xs ml-1">
              {show360 ? 'Standard View' : '360° Tour'}
            </Text>
          </TouchableOpacity>
        </View>

        {!show360 && (
          <View className="absolute bottom-4 left-4 right-4">
            <Text className="text-2xl font-black text-white shadow-lg">{property.title}</Text>
            <View className="flex-row items-center mt-1">
              <MapPin size={15} color="#10B981" />
              <Text className="text-white/90 text-xs ml-1 font-medium">{property.location}</Text>
            </View>
          </View>
        )}
      </View>

      <View className="px-4 py-4">
        {/* Main Info Box */}
        <View className={`flex-row justify-between items-center p-5 rounded-3xl border mb-6 ${
          isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200 shadow-md'
        }`}>
          <View>
            <Text className={`text-[10px] uppercase font-bold tracking-widest mb-1 ${
              isDark ? 'text-white/60' : 'text-neutral-500'
            }`}>
              {property.property_type === 'bnb' ? 'Nightly Rate' : 'Monthly Rent'}
            </Text>
            <Text className="text-2xl font-black text-emerald-500">{formatCurrency(property.price)}</Text>
          </View>
          <View className="px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30">
            <Text className="text-emerald-500 font-bold capitalize text-xs">
              {property.status || 'Available'}
            </Text>
          </View>
        </View>

        {/* Units / Rooms Breakdown */}
        {property.rooms && property.rooms.length > 0 && (
          <View className="mb-6">
            <View className="flex-row items-center justify-between mb-3">
              <Text className={`text-lg font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                Units & Rooms ({property.rooms.length})
              </Text>
              <View className="bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/30">
                <Text className="text-emerald-500 font-bold text-xs">
                  {property.rooms.filter((r: any) => r.status !== 'occupied').length} Vacant
                </Text>
              </View>
            </View>

            <View className="gap-y-2">
              {property.rooms.map((room: any, index: number) => (
                <View
                  key={index}
                  className={`p-4 rounded-2xl border flex-row items-center justify-between ${
                    isDark ? 'bg-neutral-900 border-white/10' : 'bg-white border-neutral-200 shadow-sm'
                  }`}
                >
                  <View className="flex-row items-center gap-3">
                    <View className="w-9 h-9 rounded-xl bg-emerald-500/15 items-center justify-center">
                      <Layers size={18} color="#10B981" />
                    </View>
                    <View>
                      <Text className={`font-black text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                        Unit {room.room_number}
                      </Text>
                      <Text className="text-emerald-500 text-xs font-bold">
                        KES {Number(room.rent_amount).toLocaleString()} / mo
                      </Text>
                    </View>
                  </View>

                  <View className={`px-2.5 py-1 rounded-xl border ${
                    room.status === 'occupied' 
                      ? 'bg-red-500/10 border-red-500/30' 
                      : 'bg-emerald-500/10 border-emerald-500/30'
                  }`}>
                    <Text className={`text-xs font-bold capitalize ${
                      room.status === 'occupied' ? 'text-red-500' : 'text-emerald-500'
                    }`}>
                      {room.status || 'vacant'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Stats Grid */}
        <View className="flex-row flex-wrap justify-between gap-y-3 mb-6">
          {property.bedrooms && (
            <View className={`w-[48%] border p-4 rounded-3xl items-center ${
              isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200 shadow-sm'
            }`}>
              <BedDouble size={22} color="#10B981" />
              <Text className={`font-black text-base mt-2 capitalize ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                {property.bedrooms}
              </Text>
              <Text className={`text-xs ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>Bedrooms</Text>
            </View>
          )}
          {property.bathrooms && (
            <View className={`w-[48%] border p-4 rounded-3xl items-center ${
              isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200 shadow-sm'
            }`}>
              <Bath size={22} color="#10B981" />
              <Text className={`font-black text-base mt-2 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                {property.bathrooms}
              </Text>
              <Text className={`text-xs ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>Bathrooms</Text>
            </View>
          )}
        </View>

        {/* Title Deed Registry Verification */}
        {property.title_deed_number && (
          <View className={`p-4 rounded-3xl border mb-6 flex-row items-center gap-3 ${
            isDark ? 'bg-emerald-950/20 border-emerald-500/30' : 'bg-emerald-50 border-emerald-200'
          }`}>
            <ShieldCheck size={24} color="#10B981" />
            <View className="flex-1">
              <Text className="text-emerald-500 font-black text-xs uppercase tracking-wider">
                Blockchain & Land Registry Verified
              </Text>
              <Text className={`text-xs font-mono font-bold mt-0.5 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                LR #{property.title_deed_number}
              </Text>
            </View>
          </View>
        )}

        {/* Description */}
        <View className="mb-6">
          <Text className={`text-lg font-black mb-2 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Description
          </Text>
          <Text className={`leading-relaxed text-sm ${isDark ? 'text-white/70' : 'text-neutral-600'}`}>
            {property.description || 'No description provided.'}
          </Text>
        </View>

        {/* Tenants Section */}
        <View className="mb-6">
          <Text className={`text-lg font-black mb-3 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Assigned Tenants ({tenants.length})
          </Text>
          
          {tenants.length === 0 ? (
            <View className={`border rounded-3xl p-6 items-center ${
              isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
            }`}>
              <Users size={32} color={isDark ? "#ffffff40" : "#94a3b8"} />
              <Text className={`mt-2 font-bold text-sm ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>
                No active tenants currently registered
              </Text>
            </View>
          ) : (
            <View className="gap-y-3">
              {tenants.map(t => (
                <View 
                  key={t.tenant_id} 
                  className={`border p-4 rounded-2xl flex-row justify-between items-center ${
                    isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
                  }`}
                >
                  <View>
                    <Text className={`font-bold text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}>{t.name}</Text>
                    <Text className={`text-xs mt-0.5 ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>{t.phone_number}</Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-emerald-500 font-bold text-xs">Score: {t.screening_score}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
