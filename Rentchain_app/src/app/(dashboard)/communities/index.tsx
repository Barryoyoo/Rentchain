import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert, Modal } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { communitiesAPI, propertiesAPI } from '../../../services/api';
import { Handshake, Plus, Building2, Wrench, Users, DollarSign } from 'lucide-react-native';

export default function CommunitiesScreen() {
  const { isAdmin, isAgent } = useAuth();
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
      setCommunities(communitiesRes.data);
      setProperties(propertiesRes.data);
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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-500';
      case 'medium': return 'text-yellow-500';
      case 'low': return 'text-[#1E3A2F]';
      default: return 'text-white/60';
    }
  };

  if (!isAdmin && !isAgent) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <Text className="text-white">You don't have permission to access this page.</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-black px-4 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="mb-6 flex-row justify-between items-center">
        <View>
          <Text className="text-3xl font-bold text-white">Communities</Text>
          <Text className="text-white/60 mt-1">Manage estate communities</Text>
        </View>
        <TouchableOpacity className="bg-[#1E3A2F] p-2 rounded-xl">
          <Plus size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1E3A2F" className="mt-10" />
      ) : communities.length === 0 ? (
        <View className="bg-white/5 rounded-2xl p-8 items-center justify-center mt-4">
          <Handshake size={48} color="#ffffff60" />
          <Text className="text-white/60 text-lg mt-4">No communities found</Text>
        </View>
      ) : (
        <View className="gap-y-6">
          {communities.map((community) => (
            <View key={community.community_id} className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <View className="flex-row items-center mb-4 border-b border-white/10 pb-4">
                <Building2 size={20} color="#1E3A2F" />
                <Text className="text-lg font-bold text-white ml-2 flex-1" numberOfLines={1}>{getPropertyTitle(community.property_id)}</Text>
              </View>

              <View className="gap-y-2 mb-4">
                <View className="flex-row items-center justify-between bg-black/40 p-3 rounded-lg border border-white/5">
                  <View className="flex-row items-center gap-2">
                    <DollarSign size={16} color="#1E3A2F" />
                    <Text className="text-white/60 text-xs font-bold uppercase tracking-widest">Service Charge</Text>
                  </View>
                  <Text className="text-white font-bold">{formatCurrency(community.service_charge)}/mo</Text>
                </View>

                {community.sacco_id && (
                  <View className="flex-row items-center justify-between bg-black/40 p-3 rounded-lg border border-white/5">
                    <View className="flex-row items-center gap-2">
                      <Handshake size={16} color="#3b82f6" />
                      <Text className="text-white/60 text-xs font-bold uppercase tracking-widest">SACCO ID</Text>
                    </View>
                    <Text className="text-white font-mono">{community.sacco_id}</Text>
                  </View>
                )}

                <View className="flex-row items-center justify-between bg-black/40 p-3 rounded-lg border border-white/5">
                  <View className="flex-row items-center gap-2">
                    <Users size={16} color="#a855f7" />
                    <Text className="text-white/60 text-xs font-bold uppercase tracking-widest">Committee</Text>
                  </View>
                  <Text className="text-white">{community.committee_members?.length || 0} members</Text>
                </View>
              </View>

              <View>
                <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-row items-center gap-2">
                    <Wrench size={16} color="#ffffff80" />
                    <Text className="text-white font-bold">Maintenance Requests</Text>
                  </View>
                  <TouchableOpacity className="bg-white/10 px-2 py-1 rounded-lg flex-row items-center">
                    <Plus size={12} color="#fff" />
                    <Text className="text-white text-[10px] font-bold ml-1">ADD</Text>
                  </TouchableOpacity>
                </View>
                
                {community.maintenance_requests?.length > 0 ? (
                  <View className="gap-y-2">
                    {community.maintenance_requests.slice(0, 3).map((req: any, idx: number) => (
                      <View key={idx} className="bg-black/40 p-2 rounded flex-row justify-between items-start border border-white/5">
                        <View className="flex-1 pr-2">
                          <Text className="text-white text-xs font-bold" numberOfLines={1}>{req.title}</Text>
                          <Text className="text-white/40 text-[10px]" numberOfLines={1}>{req.description}</Text>
                        </View>
                        <Text className={`text-[10px] uppercase font-black tracking-widest ${getPriorityColor(req.priority)}`}>
                          {req.priority}
                        </Text>
                      </View>
                    ))}
                    {community.maintenance_requests.length > 3 && (
                      <Text className="text-white/40 text-[10px] text-center mt-1">
                        +{community.maintenance_requests.length - 3} more
                      </Text>
                    )}
                  </View>
                ) : (
                  <Text className="text-white/40 text-xs italic">No maintenance requests</Text>
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
