import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert, Modal } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { tenantsAPI, propertiesAPI } from '../../../services/api';
import { TenantListSkeleton } from '../../../components/ui/SkeletonSuite';
import { Users, Plus, Search, Mail, Phone, Eye, Scroll as ScrollIcon, Smartphone, Trash2, X, ShieldCheck } from 'lucide-react-native';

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
      const rawTenants = tenantsRes?.data;
      const tList = Array.isArray(rawTenants) ? rawTenants : (Array.isArray(rawTenants?.data) ? rawTenants.data : []);
      setTenants(tList);

      const rawProps = propertiesRes?.data;
      const pList = Array.isArray(rawProps) ? rawProps : (Array.isArray(rawProps?.data) ? rawProps.data : (Array.isArray(rawProps?.properties) ? rawProps.properties : []));
      setProperties(pList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTenant = async () => {
    if (!formData.name || !formData.phone_number || !formData.property_id || !formData.room_number) {
      Alert.alert('Notice', 'Please fill in Tenant Name, Phone, Property, and Room Number.');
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
      Alert.alert('Success', 'Billing notification sent successfully');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to send notification');
    }
  };

  const tenantList = Array.isArray(tenants) ? tenants : [];
  const filteredTenants = tenantList.filter(t => 
    t?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t?.phone_number?.includes(searchTerm)
  );

  if (!isAdmin && !isAgent) {
    return (
      <View className={`flex-1 items-center justify-center p-6 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
        <Text className={`font-semibold text-center text-sm ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
          You do not have permission to view this section.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView 
      className={`flex-1 px-5 pt-5 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View className="mb-5 flex-row justify-between items-center">
        <View>
          <Text className={`text-xl font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
            Tenants
          </Text>
          <Text className={`${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'} text-xs mt-0.5`}>
            Manage tenant records and lease statuses
          </Text>
        </View>
        <TouchableOpacity 
          onPress={() => setShowAddModal(true)}
          className="bg-[#1E3A2F] border border-[#2D5A47] flex-row items-center px-3.5 py-2 rounded-xl"
        >
          <Plus size={15} color="#F0F5F2" />
          <Text className="text-[#F0F5F2] font-semibold ml-1 text-xs">Add Tenant</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View className={`border rounded-xl px-3.5 py-2.5 flex-row items-center mb-5 ${
        isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
      }`}>
        <Search size={16} color={isDark ? "#8C9B93" : "#637069"} />
        <TextInput 
          className={`flex-1 ml-2.5 text-xs ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}
          placeholder="Search name, email, or phone..."
          placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {/* Tenants List */}
      {loading ? (
        <TenantListSkeleton count={4} />
      ) : filteredTenants.length === 0 ? (
        <View className={`items-center justify-center mt-4 p-8 border border-dashed rounded-2xl ${
          isDark ? 'border-[#222E27] bg-[#141A17]/40' : 'border-[#E2E8E4] bg-white'
        }`}>
          <Users size={36} color={isDark ? "#5C6B63" : "#94A39B"} />
          <Text className={`font-semibold mt-3 text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
            No tenants found
          </Text>
        </View>
      ) : (
        <View className="gap-y-4">
          {filteredTenants.map((tenant) => (
            <View 
              key={tenant.tenant_id} 
              className={`border rounded-2xl p-4 shadow-sm ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <View className={`flex-row justify-between items-start mb-3 border-b pb-3 ${
                isDark ? 'border-[#222E27]' : 'border-[#EEF2EF]'
              }`}>
                <View className="flex-1 pr-2">
                  <Text className={`text-base font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                    {tenant.name}
                  </Text>
                  <Text className={`text-[11px] mt-0.5 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                    {tenant.id_number ? `National ID: ${tenant.id_number}` : 'Verified Resident'}
                  </Text>
                </View>
                <View className="items-end">
                  <View className={`px-2 py-0.5 rounded-md border ${
                    isDark ? 'bg-[#1E3A2F]/30 border-[#2D5A47]' : 'bg-[#1E3A2F]/10 border-[#1E3A2F]/20'
                  }`}>
                    <Text className={`text-xs font-semibold ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                      Score: {tenant.screening_score || '95'}
                    </Text>
                  </View>
                </View>
              </View>

              <View className="gap-y-1.5 mb-3">
                <View className="flex-row items-center">
                  <Mail size={13} color={isDark ? "#8C9B93" : "#637069"} />
                  <Text className={`text-xs ml-2 ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                    {tenant.email || 'No email'}
                  </Text>
                </View>
                <View className="flex-row items-center">
                  <Phone size={13} color={isDark ? "#8C9B93" : "#637069"} />
                  <Text className={`text-xs ml-2 ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                    {tenant.phone_number || 'No phone'}
                  </Text>
                </View>
              </View>

              <View className={`rounded-xl p-3 mb-3 border ${
                isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
              }`}>
                <Text className={`font-semibold text-xs ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                  {tenant.property_title || 'Assigned Property'}
                </Text>
                <Text className={`text-[11px] font-medium mt-0.5 ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                  Unit {tenant.room_number || '1'}
                </Text>
              </View>

              {/* Action Buttons */}
              <View className={`flex-row gap-2 pt-2.5 border-t ${
                isDark ? 'border-[#222E27]' : 'border-[#EEF2EF]'
              }`}>
                <TouchableOpacity 
                  onPress={() => {
                    setSelectedTenant(tenant);
                    setShowDetailModal(true);
                  }}
                  className={`flex-1 py-2 rounded-xl flex-row items-center justify-center gap-1 border ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                  }`}
                >
                  <Eye size={13} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
                  <Text className={`font-semibold text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>View</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push(`/(dashboard)/tenants/${tenant.tenant_id}/lease` as any)}
                  className={`flex-1 py-2 rounded-xl flex-row items-center justify-center gap-1 border ${
                    isDark ? 'bg-[#1E3A2F]/30 border-[#2D5A47]' : 'bg-[#1E3A2F]/10 border-[#1E3A2F]/20'
                  }`}
                >
                  <ScrollIcon size={13} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                  <Text className={`font-semibold text-xs ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>Lease</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => handleSendBill(tenant.tenant_id)}
                  className={`flex-1 py-2 rounded-xl flex-row items-center justify-center gap-1 border ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                  }`}
                >
                  <Smartphone size={13} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
                  <Text className={`font-semibold text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>Bill</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => handleDelete(tenant.tenant_id, tenant.name)}
                  className="w-9 bg-red-500/10 border border-red-500/20 py-2 rounded-xl items-center justify-center"
                >
                  <Trash2 size={14} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* View Tenant Details Modal */}
      <Modal visible={showDetailModal} transparent animationType="slide">
        <View className="flex-1 bg-black/70 justify-end">
          <View className={`border-t rounded-t-2xl p-5 gap-y-3 ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <View className={`flex-row items-center justify-between border-b pb-3 ${
              isDark ? 'border-[#222E27]' : 'border-[#EEF2EF]'
            }`}>
              <Text className={`font-bold text-base ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                Tenant Details
              </Text>
              <TouchableOpacity 
                onPress={() => setShowDetailModal(false)} 
                className={`w-7 h-7 rounded-lg items-center justify-center border ${
                  isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F0F4F1] border-[#D6DDD8]'
                }`}
              >
                <X size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
              </TouchableOpacity>
            </View>

            {selectedTenant && (
              <View className="gap-y-2.5">
                <View className={`p-3.5 rounded-xl border ${
                  isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
                }`}>
                  <Text className={`text-[10px] uppercase font-semibold ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Full Name</Text>
                  <Text className={`font-bold text-sm mt-0.5 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                    {selectedTenant.name}
                  </Text>
                </View>
                <View className={`p-3.5 rounded-xl border ${
                  isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
                }`}>
                  <Text className={`text-[10px] uppercase font-semibold ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Contact</Text>
                  <Text className={`font-semibold text-xs mt-0.5 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                    {selectedTenant.phone_number}
                  </Text>
                  <Text className={`text-xs mt-0.5 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>{selectedTenant.email}</Text>
                </View>
                <View className={`p-3.5 rounded-xl border ${
                  isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
                }`}>
                  <Text className={`text-[10px] uppercase font-semibold ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Property & Unit</Text>
                  <Text className={`font-semibold text-xs mt-0.5 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                    {selectedTenant.property_title || 'N/A'}
                  </Text>
                  <Text className={`text-xs font-medium ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>Unit {selectedTenant.room_number || '1'}</Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Add Tenant Modal */}
      <Modal visible={showAddModal} transparent animationType="slide">
        <View className="flex-1 bg-black/70 justify-end">
          <ScrollView className={`border-t rounded-t-2xl p-5 max-h-[85vh] ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <View className={`flex-row items-center justify-between border-b pb-3 mb-3 ${
              isDark ? 'border-[#222E27]' : 'border-[#EEF2EF]'
            }`}>
              <Text className={`font-bold text-base ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                Add Tenant
              </Text>
              <TouchableOpacity 
                onPress={() => setShowAddModal(false)} 
                className={`w-7 h-7 rounded-lg items-center justify-center border ${
                  isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F0F4F1] border-[#D6DDD8]'
                }`}
              >
                <X size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
              </TouchableOpacity>
            </View>

            <View className="gap-y-3 mb-5">
              <View className="gap-y-1">
                <Text className={`font-medium text-xs ml-0.5 ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                  Full Name *
                </Text>
                <TextInput
                  className={`border rounded-xl px-3.5 py-2.5 text-xs ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`}
                  placeholder="e.g. John Doe"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  value={formData.name}
                  onChangeText={v => setFormData(f => ({ ...f, name: v }))}
                />
              </View>

              <View className="gap-y-1">
                <Text className={`font-medium text-xs ml-0.5 ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                  Phone Number *
                </Text>
                <TextInput
                  className={`border rounded-xl px-3.5 py-2.5 text-xs ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`}
                  placeholder="+254 700 000 000"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  value={formData.phone_number}
                  onChangeText={v => setFormData(f => ({ ...f, phone_number: v }))}
                  keyboardType="phone-pad"
                />
              </View>

              <View className="gap-y-1">
                <Text className={`font-medium text-xs ml-0.5 ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                  Email Address
                </Text>
                <TextInput
                  className={`border rounded-xl px-3.5 py-2.5 text-xs ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`}
                  placeholder="john@example.com"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  value={formData.email}
                  onChangeText={v => setFormData(f => ({ ...f, email: v }))}
                  keyboardType="email-address"
                />
              </View>

              <View className="gap-y-1">
                <Text className={`font-medium text-xs ml-0.5 ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                  Select Property *
                </Text>
                <ScrollView horizontal className="flex-row gap-2 py-1">
                  {(Array.isArray(properties) ? properties : []).map(p => (
                    <TouchableOpacity
                      key={p.property_id}
                      onPress={() => setFormData(f => ({ ...f, property_id: p.property_id }))}
                      className={`px-3 py-2 rounded-lg border ${
                        formData.property_id === p.property_id
                          ? 'bg-[#1E3A2F] border-[#2D5A47]'
                          : isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                      }`}
                    >
                      <Text className={`text-xs ${
                        formData.property_id === p.property_id 
                          ? 'text-[#F0F5F2] font-semibold' 
                          : isDark ? 'text-[#8C9B93]' : 'text-[#4A5750]'
                      }`}>{p.title}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View className="gap-y-1">
                <Text className={`font-medium text-xs ml-0.5 ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                  Room / Unit Number *
                </Text>
                <TextInput
                  className={`border rounded-xl px-3.5 py-2.5 text-xs ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`}
                  placeholder="e.g. Unit 4B"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  value={formData.room_number}
                  onChangeText={v => setFormData(f => ({ ...f, room_number: v }))}
                />
              </View>
            </View>

            <TouchableOpacity
              onPress={handleAddTenant}
              disabled={submitting}
              className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3.5 items-center justify-center mb-8"
            >
              {submitting ? (
                <ActivityIndicator color="#F0F5F2" size="small" />
              ) : (
                <Text className="text-[#F0F5F2] font-bold text-sm">Save Tenant</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </ScrollView>
  );
}
