import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, RefreshControl } from 'react-native';
import { Building2, CheckCircle, Clock, Link as LinkIcon, ShieldCheck } from 'lucide-react-native';
import { api } from '../../../services/api';
import { useAppTheme } from '../../../contexts/ThemeContext';

export default function SuperAdminCompanies() {
  const { isDark } = useAppTheme();
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  const fetchCompanies = async () => {
    try {
      const res = await api.get('/superadmin/companies');
      const raw = res?.data;
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw?.companies) ? raw.companies : []));
      setCompanies(list);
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

  const cList = Array.isArray(companies) ? companies : [];
  const filteredCompanies = cList.filter(c => {
    if (filter === 'all') return true;
    return c?.status === filter;
  });

  if (loading) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  return (
    <View className={`flex-1 ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
      <View className={`p-4 border-b ${isDark ? 'bg-neutral-900 border-white/10' : 'bg-white border-neutral-200'}`}>
        <Text className={`text-2xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
          Agency Registry
        </Text>
        <Text className={`${isDark ? 'text-white/60' : 'text-neutral-500'} mt-1 text-xs`}>
          Manage and approve real estate companies.
        </Text>
        
        <View className={`flex-row mt-4 rounded-xl p-1 border ${
          isDark ? 'bg-white/5 border-white/10' : 'bg-neutral-100 border-neutral-200'
        }`}>
          {['all', 'pending', 'active', 'frozen'].map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              className={`flex-1 items-center py-2 rounded-lg ${
                filter === f ? 'bg-emerald-600 shadow-sm' : ''
              }`}
            >
              <Text className={`text-xs font-bold uppercase tracking-wider ${
                filter === f ? 'text-white' : isDark ? 'text-white/60' : 'text-neutral-600'
              }`}>
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView 
        className="flex-1 p-4"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchCompanies(); }} tintColor="#10B981" />}
      >
        <View className="gap-y-4 pb-20">
          {filteredCompanies.map((c) => (
            <View 
              key={c.company_id || c._id}
              className={`p-5 rounded-3xl border shadow-md ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className="flex-row items-center justify-between mb-3">
                <Text className={`font-black text-lg ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  {c.name}
                </Text>
                <View className="bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/30">
                  <Text className="text-emerald-500 font-bold text-xs capitalize">{c.status}</Text>
                </View>
              </View>

              <Text className={`text-xs mb-4 ${isDark ? 'text-white/70' : 'text-neutral-600'}`}>
                {c.contact_email} • {c.contact_phone || 'No phone'}
              </Text>

              {c.status === 'pending' && (
                <TouchableOpacity 
                  onPress={() => handleStatusUpdate(c.company_id || c._id, 'active')}
                  className="bg-emerald-600 py-2.5 rounded-xl items-center justify-center shadow-sm active:scale-95"
                >
                  <Text className="text-white font-black text-xs">Approve Agency</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
