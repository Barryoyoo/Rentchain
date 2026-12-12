import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, RefreshControl } from 'react-native';
import { Building2, CheckCircle, Clock, Send as PaperPlaneTilt } from 'lucide-react-native';
import { api } from '../../../services/api';
import { useAppTheme } from '../../../contexts/ThemeContext';

export default function SuperAdminBilling() {
  const { isDark } = useAppTheme();
  const [report, setReport] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dispatching, setDispatching] = useState<string | null>(null);

  const fetchBilling = async () => {
    try {
      const res = await api.get('/superadmin/billing');
      const raw = res?.data;
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw?.report) ? raw.report : []));
      setReport(list);
    } catch (err) {
      console.error('Failed to load billing report', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBilling();
  }, []);

  const sendInvoice = async (id: string) => {
    try {
      setDispatching(id);
      await api.post(`/superadmin/billing/${id}/invoice`);
    } catch (err) {
      console.error('Failed to dispatch receipt', err);
    } finally {
      setDispatching(null);
    }
  };

  const approveSetup = async (id: string) => {
    try {
      await api.put(`/superadmin/billing/${id}/approve-setup`);
      fetchBilling();
    } catch (err) {
      console.error('Failed to update setup fee status', err);
    }
  };

  const rList = Array.isArray(report) ? report : [];
  const totalDues = rList.reduce((sum, item) => sum + (item?.monthly_due || 0), 0);
  const totalProperties = rList.reduce((sum, item) => sum + (item?.property_count || 0), 0);

  const formatCurrency = (amount: number) => {
    return `KES ${amount.toLocaleString('en-US')}`;
  };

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
          Billing Control
        </Text>
        <Text className={`${isDark ? 'text-white/60' : 'text-neutral-500'} mt-1 text-xs`}>
          Platform revenue tracking and agency invoicing.
        </Text>
      </View>

      <ScrollView 
        className="flex-1 p-4"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchBilling(); }} tintColor="#10B981" />}
      >
        {/* KPI Cards */}
        <View className="flex-row gap-3 mb-6">
          <View className={`flex-1 p-4 rounded-3xl border shadow-sm ${
            isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
          }`}>
            <Text className={`text-[10px] font-bold uppercase tracking-wider ${
              isDark ? 'text-white/50' : 'text-neutral-500'
            }`}>Total MRR</Text>
            <Text className="text-xl font-black text-emerald-500 mt-1">
              {formatCurrency(totalDues)}
            </Text>
          </View>
          <View className={`flex-1 p-4 rounded-3xl border shadow-sm ${
            isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
          }`}>
            <Text className={`text-[10px] font-bold uppercase tracking-wider ${
              isDark ? 'text-white/50' : 'text-neutral-500'
            }`}>Properties</Text>
            <Text className={`text-xl font-black mt-1 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
              {totalProperties}
            </Text>
          </View>
        </View>

        {/* Agency Invoices */}
        <View className="gap-y-4 pb-20">
          {report.map((item) => (
            <View 
              key={item.company_id}
              className={`p-5 rounded-3xl border shadow-md ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className="flex-row items-center justify-between mb-3">
                <Text className={`font-black text-lg ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  {item.company_name}
                </Text>
                <Text className="text-emerald-500 font-black text-base">
                  {formatCurrency(item.monthly_due)}
                </Text>
              </View>

              <Text className={`text-xs mb-4 ${isDark ? 'text-white/70' : 'text-neutral-600'}`}>
                {item.property_count} Managed Properties
              </Text>

              <TouchableOpacity 
                onPress={() => sendInvoice(item.company_id)}
                disabled={dispatching === item.company_id}
                className="bg-emerald-600 py-2.5 rounded-xl items-center justify-center flex-row shadow-sm active:scale-95"
              >
                {dispatching === item.company_id ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <PaperPlaneTilt size={16} color="#fff" />
                    <Text className="text-white font-bold ml-1.5 text-xs">Dispatch Invoice</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
