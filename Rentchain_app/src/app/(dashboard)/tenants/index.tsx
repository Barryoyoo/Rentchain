import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert, Modal } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { tenantsAPI, propertiesAPI } from '../../../services/api';
import { Users, Plus, Search, Mail, Phone, Star, Eye, Scroll as ScrollIcon, Smartphone, Trash2, X, Check, Building2 } from 'lucide-react-native';

export default function TenantsScreen() {
  const { isAdmin, isAgent } = useAuth();
  const { isDark } = useAppTheme();
  const [tenants, setTenants] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<any>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone_number: '',
    id_number: '',
    property_id: '',
    room_number: '',
  });
  const [submitting, setSubmitting] = useState(false);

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
      setTenants(tenantsRes.data || []);
      setProperties(propertiesRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTenant = async () => {
    if (!formData.name || !formData.phone_number || !formData.property_id || !formData.room_number) {
      Alert.alert('Missing Fields', 'Please fill in Tenant Name, Phone, Property, and Room Number.');
      return;
    }
    setSubmitting(true);
    try {
      await tenantsAPI.create(formData);
      Alert.alert('Success', 'Tenant added successfully!');
      setShowAddModal(false);
      setFormData({ name: '', email: '', phone_number: '', id_number: '', property_id: '', room_number: '' });
      fetchData();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to add tenant');
    } finally {
      setSubmitting(false);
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
    t.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.phone_number?.includes(searchTerm)
  );

  if (!isAdmin && !isAgent) {
    return (
      <View className={`flex-1 items-center justify-center p-6 ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
        <Text className={`font-bold text-center ${isDark ? 'text-white' : 'text-neutral-900'}`}>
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
      {/* Header */}
      <View className="mb-6 flex-row justify-between items-center">
        <View>
          <Text className={`text-3xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Tenants
          </Text>
          <Text className={`${isDark ? 'text-white/60' : 'text-neutral-500'} mt-1 text-sm`}>
            Manage tenant information and leases
          </Text>
        </View>
        <TouchableOpacity 
          onPress={() => setShowAddModal(true)}
          className="bg-emerald-600 flex-row items-center px-4 py-2.5 rounded-xl shadow-md active:scale-95 border border-emerald-500/30"
        >
          <Plus size={18} color="#fff" />
          <Text className="text-white font-bold ml-1.5 text-sm">Add Tenant</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View className={`border rounded-2xl px-4 py-3 flex-row items-center mb-6 shadow-sm ${
        isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
      }`}>
        <Search size={18} color="#10B981" />
        <TextInput 
          className={`flex-1 ml-3 font-medium text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}
          placeholder="Search name, email, or phone..."
          placeholderTextColor={isDark ? "#ffffff50" : "#94a3b8"}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {/* Tenants List */}
      {loading ? (
        <ActivityIndicator size="large" color="#10B981" className="mt-10" />
      ) : filteredTenants.length === 0 ? (
        <View className={`items-center justify-center mt-6 p-8 border border-dashed rounded-3xl ${
          isDark ? 'border-white/15 bg-neutral-900/50' : 'border-neutral-200 bg-white'
        }`}>
          <Users size={48} color={isDark ? "#ffffff40" : "#94a3b8"} />
          <Text className={`font-bold mt-4 text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            No tenants found
          </Text>
          <Text className={`text-xs mt-1 text-center ${isDark ? 'text-white/40' : 'text-neutral-500'}`}>
            Tap 'Add Tenant' to register a new tenant.
          </Text>
        </View>
      ) : (
        <View className="gap-y-4">
          {filteredTenants.map((tenant) => (
            <View 
              key={tenant.tenant_id} 
              className={`border rounded-3xl p-5 shadow-lg ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className={`flex-row justify-between items-start mb-4 border-b pb-4 ${
                isDark ? 'border-white/10' : 'border-neutral-200'
              }`}>
                <View className="flex-1 pr-2">
                  <Text className={`text-lg font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                    {tenant.name}
                  </Text>
                  <Text className={`text-xs mt-0.5 ${isDark ? 'text-white/50' : 'text-neutral-500'}`}>
                    ID: {tenant.id_number || 'N/A'}
                  </Text>
                </View>
                <View className="items-end">
                  <View className="flex-row items-center gap-1 mb-1 bg-yellow-500/10 px-2 py-0.5 rounded-lg border border-yellow-500/30">
                    <Star size={12} color="#eab308" fill="#eab308" />
                    <Text className="text-yellow-500 font-black text-xs">{tenant.screening_score || '95'}</Text>
                  </View>
                  <Text className={`text-[9px] uppercase font-bold tracking-widest ${
                    isDark ? 'text-white/40' : 'text-neutral-400'
                  }`}>Score</Text>
                </View>
              </View>

              <View className="gap-y-2 mb-4">
                <View className="flex-row items-center">
                  <Mail size={14} color="#10B981" />
                  <Text className={`text-xs ml-2.5 font-medium ${isDark ? 'text-white/80' : 'text-neutral-700'}`}>
                    {tenant.email || 'No email'}
                  </Text>
                </View>
                <View className="flex-row items-center">
                  <Phone size={14} color="#10B981" />
                  <Text className={`text-xs ml-2.5 font-medium ${isDark ? 'text-white/80' : 'text-neutral-700'}`}>
                    {tenant.phone_number || 'No phone'}
                  </Text>
                </View>
              </View>

              <View className={`rounded-2xl p-3.5 mb-4 border ${
                isDark ? 'bg-white/5 border-white/10' : 'bg-neutral-50 border-neutral-200'
              }`}>
                <Text className={`font-bold text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  {tenant.property_title || 'Assigned Property'}
                </Text>
                <Text className="text-emerald-500 text-xs font-black mt-1 uppercase tracking-widest">
                  Unit {tenant.room_number || '1'}
                </Text>
              </View>

              {/* Functional Action Buttons */}
              <View className={`flex-row gap-2 pt-3 border-t ${
                isDark ? 'border-white/10' : 'border-neutral-200'
              }`}>
                <TouchableOpacity 
                  onPress={() => {
                    setSelectedTenant(tenant);
                    setShowDetailModal(true);
                  }}
                  className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 border active:scale-95 ${
                    isDark ? 'bg-white/10 border-white/10' : 'bg-neutral-100 border-neutral-200'
                  }`}
                >
                  <Eye size={16} color={isDark ? "#fff" : "#121614"} />
                  <Text className={`font-bold text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>View</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push(`/(dashboard)/tenants/${tenant.tenant_id}/lease` as any)}
                  className="flex-1 bg-emerald-600/15 border border-emerald-500/30 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 active:scale-95"
                >
                  <ScrollIcon size={16} color="#10B981" />
                  <Text className="text-emerald-500 font-bold text-xs">Lease</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => handleSendBill(tenant.tenant_id)}
                  className="flex-1 bg-blue-500/15 border border-blue-500/30 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 active:scale-95"
                >
                  <Smartphone size={16} color="#3b82f6" />
                  <Text className="text-blue-500 font-bold text-xs">SMS Bill</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => handleDelete(tenant.tenant_id, tenant.name)}
                  className="w-11 bg-red-500/15 border border-red-500/30 py-2.5 rounded-xl items-center justify-center active:scale-95"
                >
                  <Trash2 size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* View Tenant Details Modal */}
      <Modal visible={showDetailModal} transparent animationType="slide">
        <View className="flex-1 bg-black/80 justify-end">
          <View className={`border-t rounded-t-3xl p-6 space-y-4 ${
            isDark ? 'bg-neutral-900 border-white/20' : 'bg-white border-neutral-200'
          }`}>
            <View className={`flex-row items-center justify-between border-b pb-4 ${
              isDark ? 'border-white/10' : 'border-neutral-200'
            }`}>
              <Text className={`font-black text-xl ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                Tenant Details
              </Text>
              <TouchableOpacity 
                onPress={() => setShowDetailModal(false)} 
                className={`w-8 h-8 rounded-full items-center justify-center ${
                  isDark ? 'bg-white/10' : 'bg-neutral-100'
                }`}
              >
                <X size={18} color={isDark ? "#fff" : "#121614"} />
              </TouchableOpacity>
            </View>

            {selectedTenant && (
              <View className="space-y-3">
                <View className={`p-4 rounded-2xl border ${
                  isDark ? 'bg-white/5 border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}>
                  <Text className={`text-xs ${isDark ? 'text-white/50' : 'text-neutral-500'}`}>Full Name</Text>
                  <Text className={`font-bold text-lg mt-0.5 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                    {selectedTenant.name}
                  </Text>
                </View>
                <View className={`p-4 rounded-2xl border ${
                  isDark ? 'bg-white/5 border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}>
                  <Text className={`text-xs ${isDark ? 'text-white/50' : 'text-neutral-500'}`}>Phone & Email</Text>
                  <Text className={`font-bold text-sm mt-0.5 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                    {selectedTenant.phone_number}
                  </Text>
                  <Text className="text-emerald-500 text-xs mt-0.5">{selectedTenant.email}</Text>
                </View>
                <View className={`p-4 rounded-2xl border ${
                  isDark ? 'bg-white/5 border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}>
                  <Text className={`text-xs ${isDark ? 'text-white/50' : 'text-neutral-500'}`}>Property & Unit</Text>
                  <Text className={`font-bold text-sm mt-0.5 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                    {selectedTenant.property_title || 'N/A'}
                  </Text>
                  <Text className="text-emerald-500 text-xs font-bold">Unit {selectedTenant.room_number || '1'}</Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Add Tenant Modal */}
      <Modal visible={showAddModal} transparent animationType="slide">
        <View className="flex-1 bg-black/80 justify-end">
          <ScrollView className={`border-t rounded-t-3xl p-6 max-h-[85vh] ${
            isDark ? 'bg-neutral-900 border-white/20' : 'bg-white border-neutral-200'
          }`}>
            <View className={`flex-row items-center justify-between border-b pb-4 mb-4 ${
              isDark ? 'border-white/10' : 'border-neutral-200'
            }`}>
              <Text className={`font-black text-xl ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                Add New Tenant
              </Text>
              <TouchableOpacity 
                onPress={() => setShowAddModal(false)} 
                className={`w-8 h-8 rounded-full items-center justify-center ${
                  isDark ? 'bg-white/10' : 'bg-neutral-100'
                }`}
              >
                <X size={18} color={isDark ? "#fff" : "#121614"} />
              </TouchableOpacity>
            </View>

            <View className="space-y-4 mb-6">
              <View>
                <Text className={`font-bold text-xs mb-1.5 ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
                  Full Name
                </Text>
                <TextInput
                  className={`border rounded-xl px-4 py-3 font-medium ${
                    isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                  placeholder="e.g. John Doe"
                  placeholderTextColor={isDark ? "#ffffff50" : "#94a3b8"}
                  value={formData.name}
                  onChangeText={v => setFormData(f => ({ ...f, name: v }))}
                />
              </View>

              <View>
                <Text className={`font-bold text-xs mb-1.5 ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
                  Phone Number
                </Text>
                <TextInput
                  className={`border rounded-xl px-4 py-3 font-medium ${
                    isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                  placeholder="+254 700 000 000"
                  placeholderTextColor={isDark ? "#ffffff50" : "#94a3b8"}
                  value={formData.phone_number}
                  onChangeText={v => setFormData(f => ({ ...f, phone_number: v }))}
                  keyboardType="phone-pad"
                />
              </View>

              <View>
                <Text className={`font-bold text-xs mb-1.5 ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
                  Email Address
                </Text>
                <TextInput
                  className={`border rounded-xl px-4 py-3 font-medium ${
                    isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                  placeholder="john@example.com"
                  placeholderTextColor={isDark ? "#ffffff50" : "#94a3b8"}
                  value={formData.email}
                  onChangeText={v => setFormData(f => ({ ...f, email: v }))}
                  keyboardType="email-address"
                />
              </View>

              <View>
                <Text className={`font-bold text-xs mb-1.5 ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
                  Select Property
                </Text>
                <ScrollView horizontal className="flex-row gap-2 py-1">
                  {properties.map(p => (
                    <TouchableOpacity
                      key={p.property_id}
                      onPress={() => setFormData(f => ({ ...f, property_id: p.property_id }))}
                      className={`px-4 py-2.5 rounded-xl border ${
                        formData.property_id === p.property_id
                          ? 'bg-emerald-600 border-emerald-400'
                          : isDark ? 'bg-white/10 border-white/20' : 'bg-neutral-100 border-neutral-300'
                      }`}
                    >
                      <Text className={`font-bold text-xs ${
                        formData.property_id === p.property_id 
                          ? 'text-white' 
                          : isDark ? 'text-white' : 'text-neutral-800'
                      }`}>{p.title}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View>
                <Text className={`font-bold text-xs mb-1.5 ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
                  Room / Unit Number
                </Text>
                <TextInput
                  className={`border rounded-xl px-4 py-3 font-medium ${
                    isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                  placeholder="e.g. A1, 102, G-01"
                  placeholderTextColor={isDark ? "#ffffff50" : "#94a3b8"}
                  value={formData.room_number}
                  onChangeText={v => setFormData(f => ({ ...f, room_number: v }))}
                />
              </View>
            </View>

            <TouchableOpacity
              onPress={handleAddTenant}
              disabled={submitting}
              className="w-full h-13 bg-emerald-600 rounded-2xl items-center justify-center shadow-md active:scale-95 mb-8"
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white font-black text-base">Save Tenant</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </ScrollView>
  );
}
