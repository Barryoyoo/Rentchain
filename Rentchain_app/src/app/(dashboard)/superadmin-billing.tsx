import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, RefreshControl } from 'react-native';
import { Building2, CheckCircle, Clock, Send as PaperPlaneTilt } from 'lucide-react-native';
import { api } from '@/services/api';

export default function SuperAdminBilling() {
  const [report, setReport] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dispatching, setDispatching] = useState<string | null>(null);

  const fetchBilling = async () => {
    try {
      const res = await api.get('/superadmin/billing');
      setReport(res.data || []);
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

  const totalDues = report.reduce((sum, item) => sum + item.monthly_due, 0);
  const totalProperties = report.reduce((sum, item) => sum + item.property_count, 0);

  const formatCurrency = (amount: number) => {
    return `KES ${amount.toLocaleString('en-US')}`;
  };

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
        <Text className="text-2xl font-bold text-gray-900 dark:text-white">Billing Control</Text>
        <Text className="text-gray-500 dark:text-gray-400 mt-1">Platform revenue tracking and agency invoicing.</Text>
      </View>

      <ScrollView 
        className="flex-1"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchBilling(); }} />}
      >
        <View className="p-4 space-y-4">
          <View className="flex-row flex-wrap justify-between gap-4">
            <View className="flex-1 min-w-[150px] bg-[#10b981]/10 p-4 rounded-xl border border-[#10b981]/20">
              <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">Total Monthly Rev</Text>
              <Text className="text-2xl font-bold text-[#10b981] mt-2">{formatCurrency(totalDues)}</Text>
              <Text className="text-[10px] text-gray-500 mt-1">Based on {totalProperties} units</Text>
            </View>
            <View className="flex-1 min-w-[150px] bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
              <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">Active Agencies</Text>
              <Text className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{report.length}</Text>
              <Text className="text-[10px] text-gray-500 mt-1">With active subscription</Text>
            </View>
          </View>

          <View className="mt-4">
            <Text className="text-lg font-bold text-gray-900 dark:text-white mb-4">Agency Receipt Tracker</Text>
            
            <View className="space-y-3 pb-20">
              {report.map((item) => (
                <View key={item.company_id} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                  <View className="flex-row justify-between items-start">
                    <View>
                      <Text className="font-bold text-gray-900 dark:text-white text-lg">{item.name}</Text>
                      <Text className="text-xs text-gray-500">{item.subdomain}.rentchain.co.ke</Text>
                    </View>
                    <View className={`px-2 py-1 rounded-full flex-row items-center ${
                      item.setup_fee_paid ? 'bg-green-100 dark:bg-green-900/30' : 'bg-amber-100 dark:bg-amber-900/30'
                    }`}>
                      {item.setup_fee_paid ? (
                        <>
                          <CheckCircle size={12} color="#15803d" />
                          <Text className="text-[10px] font-bold text-green-700 dark:text-green-400 ml-1 uppercase">Paid</Text>
                        </>
                      ) : (
                        <>
                          <Clock size={12} color="#b45309" />
                          <Text className="text-[10px] font-bold text-amber-700 dark:text-amber-400 ml-1 uppercase">Pending</Text>
                        </>
                      )}
                    </View>
                  </View>

                  <View className="flex-row mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                    <View className="flex-1">
                      <Text className="text-xs text-gray-500">Properties</Text>
                      <View className="flex-row items-center mt-1">
                        <Building2 size={14} color="#6b7280" />
                        <Text className="font-bold text-gray-900 dark:text-white ml-1">{item.property_count}</Text>
                      </View>
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs text-gray-500">Platform Due</Text>
                      <Text className="font-bold text-[#10b981] mt-1">{formatCurrency(item.monthly_due)}</Text>
                    </View>
                  </View>

                  <View className="mt-4 flex-row gap-2">
                    <TouchableOpacity 
                      className={`flex-1 flex-row items-center justify-center py-3 rounded-lg ${
                        dispatching === item.company_id ? 'bg-[#10b981]/50' : 'bg-[#10b981]'
                      }`}
                      onPress={() => sendInvoice(item.company_id)}
                      disabled={dispatching === item.company_id}
                    >
                      {dispatching === item.company_id ? (
                        <ActivityIndicator size="small" color="white" />
                      ) : (
                        <>
                          <PaperPlaneTilt size={16} color="white" />
                          <Text className="text-white font-bold ml-2">Dispatch Receipt</Text>
                        </>
                      )}
                    </TouchableOpacity>

                    {!item.setup_fee_paid && (
                      <TouchableOpacity 
                        className="flex-1 flex-row items-center justify-center py-3 rounded-lg border border-[#10b981]"
                        onPress={() => approveSetup(item.company_id)}
                      >
                        <CheckCircle size={16} color="#10b981" />
                        <Text className="text-[#10b981] font-bold ml-2">Approve Setup</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}

              {report.length === 0 && (
                <View className="py-10 items-center">
                  <Text className="text-gray-500">No billing data found.</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
