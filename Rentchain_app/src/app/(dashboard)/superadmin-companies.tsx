import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, RefreshControl } from 'react-native';
import { Building2, CheckCircle, Clock, Link as LinkIcon, ShieldCheck } from 'lucide-react-native';
import { api } from '@/services/api';

export default function SuperAdminCompanies() {
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  const fetchCompanies = async () => {
    try {
      const res = await api.get('/superadmin/companies');
      setCompanies(res.data || []);
    } catch (err) {
      console.error('Failed to fetch agencies', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      await api.put(`/superadmin/companies/${id}/status`, { status });
      fetchCompanies();
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const filteredCompanies = companies.filter(c => {
    if (filter === 'all') return true;
    return c.status === filter;
  });

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <View className="p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white">Agency Registry</Text>
        <Text className="text-gray-500 dark:text-gray-400 mt-1">Manage and approve real estate companies.</Text>
        
        <View className="flex-row mt-4 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
          {['all', 'pending', 'active', 'frozen'].map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              className={`flex-1 items-center py-2 rounded-md ${
                filter === f ? 'bg-[#10b981] shadow-sm' : ''
              }`}
            >
              <Text className={`text-xs font-bold uppercase tracking-wider ${
                filter === f ? 'text-white' : 'text-gray-500 dark:text-gray-400'
              }`}>
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView 
        className="flex-1 p-4"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchCompanies(); }} />}
      >
        <View className="space-y-4 pb-20">
          {filteredCompanies.map((c) => (
            <View key={c.company_id} className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
              <View className={`h-1.5 w-full ${
                c.status === 'active' ? 'bg-[#10b981]' : 
                c.status === 'pending' ? 'bg-[#f59e0b]' : 'bg-[#ef4444]'
              }`} />
              <View className="p-4">
                <View className="flex-row justify-between items-start">
                  <View className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-xl items-center justify-center border border-gray-200 dark:border-gray-600">
                    <Building2 size={24} color="#9ca3af" />
                  </View>
                  <View className={`px-2 py-1 rounded-full ${
                    c.status === 'active' ? 'bg-green-100 dark:bg-green-900/30' : 
                    c.status === 'pending' ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-red-100 dark:bg-red-900/30'
                  }`}>
                    <Text className={`text-[10px] font-black uppercase tracking-widest ${
                      c.status === 'active' ? 'text-green-700 dark:text-green-400' : 
                      c.status === 'pending' ? 'text-amber-700 dark:text-amber-400' : 'text-red-700 dark:text-red-400'
                    }`}>
                      {c.status}
                    </Text>
                  </View>
                </View>

                <Text className="text-xl font-bold text-gray-900 dark:text-white mt-3">{c.name}</Text>
                <View className="flex-row items-center mt-1">
                  <LinkIcon size={12} color="#6b7280" />
                  <Text className="text-xs text-gray-500 dark:text-gray-400 ml-1">{c.subdomain}.rentchain.co.ke</Text>
                </View>

                <View className="flex-row gap-4 mt-4">
                  <View className="flex-1 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl border border-gray-100 dark:border-gray-700">
                    <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Properties</Text>
                    <Text className="text-xl font-bold text-gray-900 dark:text-white mt-1">{c.property_count || 0}</Text>
                  </View>
                  <View className="flex-1 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl border border-gray-100 dark:border-gray-700">
                    <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Tenants</Text>
                    <Text className="text-xl font-bold text-gray-900 dark:text-white mt-1">{c.tenant_count || 0}</Text>
                  </View>
                </View>

                <View className="flex-row gap-2 mt-4">
                  {c.status === 'pending' && (
                    <TouchableOpacity 
                      className="flex-1 flex-row items-center justify-center bg-[#10b981] rounded-lg py-2"
                      onPress={() => handleStatusUpdate(c.company_id, 'active')}
                    >
                      <CheckCircle size={16} color="white" className="mr-1" />
                      <Text className="text-white font-bold ml-1">Approve</Text>
                    </TouchableOpacity>
                  )}
                  {c.status === 'active' && (
                    <TouchableOpacity 
                      className="flex-1 flex-row items-center justify-center border border-red-200 dark:border-red-900/50 rounded-lg py-2"
                      onPress={() => handleStatusUpdate(c.company_id, 'frozen')}
                    >
                      <Clock size={16} color="#ef4444" className="mr-1" />
                      <Text className="text-red-500 dark:text-red-400 font-bold ml-1">Freeze</Text>
                    </TouchableOpacity>
                  )}
                  {c.status === 'frozen' && (
                    <TouchableOpacity 
                      className="flex-1 flex-row items-center justify-center bg-[#10b981] rounded-lg py-2"
                      onPress={() => handleStatusUpdate(c.company_id, 'active')}
                    >
                      <CheckCircle size={16} color="white" className="mr-1" />
                      <Text className="text-white font-bold ml-1">Activate</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          ))}

          {filteredCompanies.length === 0 && (
            <View className="py-20 items-center">
              <Building2 size={48} color="#9ca3af" opacity={0.5} />
              <Text className="text-lg font-bold text-gray-500 dark:text-gray-400 mt-4">No agencies found</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
