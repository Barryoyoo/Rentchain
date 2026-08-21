import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { tenantsAPI, propertiesAPI } from '../../../services/api';
import { Users, Plus, Search, Mail, Phone, Star, Eye, Scroll as ScrollIcon, Smartphone, Trash2 } from 'lucide-react-native';

export default function TenantsScreen() {
  const { isAdmin, isAgent } = useAuth();
  const [tenants, setTenants] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tenantsRes, propertiesRes] = await Promise.all([
        tenantsAPI.getAll({}),
        propertiesAPI.getAll({})
      ]);
      setTenants(tenantsRes.data);
      setProperties(propertiesRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (tenantId: string, name: string) => {
    Alert.alert(
      'Remove Tenant',
      `Are you sure you want to remove "${name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            try {
              await tenantsAPI.delete(tenantId);
              fetchData();
            } catch (err) {
              Alert.alert('Error', 'Failed to remove tenant');
            }
          }
        }
      ]
    );
  };

  const handleSendBill = async (tenantId: string) => {
    try {
      await tenantsAPI.sendBill(tenantId);
      Alert.alert('Success', 'Billing SMS sent successfully');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to send SMS');
    }
  };

  const filteredTenants = tenants.filter(t => 
    t.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAdmin && !isAgent) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <Text className="text-white">You don't have permission to access this page.</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-black px-4 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Header */}
      <View className="mb-6 flex-row justify-between items-center">
        <View>
          <Text className="text-3xl font-bold text-white">Tenants</Text>
          <Text className="text-white/60 mt-1">Manage tenant information</Text>
        </View>
        <TouchableOpacity className="bg-[#1E3A2F] flex-row items-center px-4 py-2 rounded-xl">
          <Plus size={20} color="#fff" />
          <Text className="text-white font-bold ml-2">Add</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View className="bg-white/10 rounded-xl px-4 py-3 flex-row items-center mb-6">
        <Search size={20} color="#ffffff60" />
        <TextInput 
          className="flex-1 ml-3 text-white"
          placeholder="Search tenants..."
          placeholderTextColor="#ffffff60"
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {/* Tenants List */}
      {loading ? (
        <ActivityIndicator size="large" color="#1E3A2F" className="mt-10" />
      ) : filteredTenants.length === 0 ? (
        <View className="items-center justify-center mt-10">
          <Users size={48} color="#ffffff60" />
          <Text className="text-white/60 mt-4 text-lg">No tenants found</Text>
        </View>
      ) : (
        <View className="gap-y-4">
          {filteredTenants.map((tenant) => (
            <View key={tenant.tenant_id} className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <View className="flex-row justify-between items-start mb-4 border-b border-white/10 pb-4">
                <View>
                  <Text className="text-lg font-bold text-white">{tenant.name}</Text>
                  <Text className="text-white/60 text-xs mt-1">ID: {tenant.id_number}</Text>
                </View>
                <View className="items-end">
                  <View className="flex-row items-center gap-1 mb-1">
                    <Star size={12} color="#eab308" />
                    <Text className="text-yellow-500 font-bold text-xs">{tenant.screening_score}</Text>
                  </View>
                  <Text className="text-white/40 text-[10px] uppercase tracking-widest">Score</Text>
                </View>
              </View>

              <View className="gap-y-2 mb-4">
                <View className="flex-row items-center">
                  <Mail size={14} color="#ffffff60" />
                  <Text className="text-white/80 text-sm ml-2">{tenant.email}</Text>
                </View>
                <View className="flex-row items-center">
                  <Phone size={14} color="#ffffff60" />
                  <Text className="text-white/80 text-sm ml-2">{tenant.phone_number}</Text>
                </View>
              </View>

              <View className="bg-white/5 rounded-xl p-3 mb-4">
                <Text className="text-white text-sm">{tenant.property_title}</Text>
                <Text className="text-[#1E3A2F] text-xs font-bold mt-1 uppercase tracking-widest">
                  Unit {tenant.room_number}
                </Text>
              </View>

              {/* Actions */}
              <View className="flex-row gap-2 pt-4 border-t border-white/10">
                <TouchableOpacity className="flex-1 bg-white/10 py-2 rounded-xl items-center justify-center">
                  <Eye size={16} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity className="flex-1 bg-white/10 py-2 rounded-xl items-center justify-center">
                  <ScrollIcon size={16} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={() => handleSendBill(tenant.tenant_id)}
                  className="flex-1 bg-[#1E3A2F]/20 py-2 rounded-xl items-center justify-center"
                >
                  <Smartphone size={16} color="#1E3A2F" />
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={() => handleDelete(tenant.tenant_id, tenant.name)}
                  className="w-12 bg-red-500/20 py-2 rounded-xl items-center justify-center"
                >
                  <Trash2 size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
