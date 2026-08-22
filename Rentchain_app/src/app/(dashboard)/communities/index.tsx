import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert, Modal } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { communitiesAPI, propertiesAPI } from '../../../services/api';
import { Handshake, Plus, Building2, Wrench, Users, DollarSign } from 'lucide-react-native';

export default function CommunitiesScreen() {
  const { isAdmin, isAgent } = useAuth();
  const { isDark } = useAppTheme();
  const [communities, setCommunities] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [communitiesRes, propertiesRes] = await Promise.all([
        communitiesAPI.getAll(),
        propertiesAPI.getAll({}),
      ]);
      setCommunities(communitiesRes.data || []);
      setProperties(propertiesRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin || isAgent) fetchData();
  }, [isAdmin, isAgent]);

  const formatCurrency = (amount: number) => {
    return `KES ${amount?.toLocaleString() || 0}`;
  };

  const getPropertyTitle = (propertyId: string) => {
    const property = properties.find(p => p.property_id === propertyId);
    return property?.title || 'Unknown Property';
  };

  if (!isAdmin && !isAgent) {
    return (
      <View className={`flex-1 items-center justify-center p-6 ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
        <Text className={`font-bold ${isDark ? 'text-white' : 'text-neutral-900'}`}>
          You don't have permission to access this page.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView 
      className={`flex-1 px-4 pt-6 ${isDark ? 'bg-black' : 'bg-neutral-50'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
    >
      <View className="mb-6 flex-row justify-between items-center">
        <View>
          <Text className={`text-3xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Communities
          </Text>
          <Text className={`${isDark ? 'text-white/60' : 'text-neutral-500'} mt-1 text-sm`}>
            Estate and tenant community boards
          </Text>
        </View>
      </View>

      {/* List */}
      {loading ? (
        <ActivityIndicator size="large" color="#10B981" className="mt-10" />
      ) : communities.length === 0 ? (
        <View className={`items-center justify-center mt-6 p-8 border border-dashed rounded-3xl ${
          isDark ? 'border-white/15 bg-neutral-900/50' : 'border-neutral-200 bg-white'
        }`}>
          <Handshake size={48} color={isDark ? "#ffffff40" : "#94a3b8"} />
          <Text className={`font-bold text-base mt-3 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            No community boards active
          </Text>
        </View>
      ) : (
        <View className="gap-y-4">
          {communities.map((comm) => (
            <View 
              key={comm.community_id || comm._id} 
              className={`border rounded-3xl p-5 shadow-lg ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className="flex-row items-center justify-between mb-3">
                <Text className={`font-black text-lg ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  {comm.name}
                </Text>
                <View className="bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/30">
                  <Text className="text-emerald-500 font-bold text-xs">
                    {comm.member_count || 0} Members
                  </Text>
                </View>
              </View>
              <Text className={`text-xs mb-3 ${isDark ? 'text-white/70' : 'text-neutral-600'}`}>
                {comm.description || 'Community board for property notices and announcements.'}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
