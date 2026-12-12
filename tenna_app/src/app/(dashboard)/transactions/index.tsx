import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { transactionsAPI } from '../../../services/api';
import { Clock, Plus, Search, CheckCircle, XCircle, ShieldCheck, Download, Smartphone } from 'lucide-react-native';

export default function TransactionsScreen() {
  const { isAdmin, isAgent } = useAuth();
  const { isDark } = useAppTheme();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await transactionsAPI.getAll();
      const raw = res?.data;
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw?.transactions) ? raw.transactions : []));
      setTransactions(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (id: string) => {
    try {
      await transactionsAPI.verify(id);
      Alert.alert('Success', 'Transaction verified');
      fetchData();
    } catch (err) {
      Alert.alert('Error', 'Verification failed');
    }
  };

  const formatCurrency = (amount: number) => {
    return `KES ${amount.toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };

  const txnList = Array.isArray(transactions) ? transactions : [];
  const filteredTransactions = txnList.filter(txn =>
    txn?.receipt_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    txn?.tenant_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    txn?.property_title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle size={16} color="#10B981" />;
      case 'pending': return <Clock size={16} color="#eab308" />;
      case 'pending_verification': return <ShieldCheck size={16} color="#3b82f6" />;
      case 'failed': return <XCircle size={16} color="#ef4444" />;
      default: return <Clock size={16} color={isDark ? "#ffffff60" : "#94a3b8"} />;
    }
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
            Transactions
          </Text>
          <Text className={`${isDark ? 'text-white/60' : 'text-neutral-500'} mt-1 text-sm`}>
            Manage rent payments & billing
          </Text>
        </View>
      </View>

      {/* Search */}
      <View className={`border rounded-2xl px-4 py-3 flex-row items-center mb-6 shadow-sm ${
        isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
      }`}>
        <Search size={18} color="#10B981" />
        <TextInput 
          className={`flex-1 ml-3 font-medium text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}
          placeholder="Search receipt, tenant, or property..."
          placeholderTextColor={isDark ? "#ffffff50" : "#94a3b8"}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {/* List */}
      {loading ? (
        <ActivityIndicator size="large" color="#10B981" className="mt-10" />
      ) : filteredTransactions.length === 0 ? (
        <View className={`items-center justify-center mt-6 p-8 border border-dashed rounded-3xl ${
          isDark ? 'border-white/15 bg-neutral-900/50' : 'border-neutral-200 bg-white'
        }`}>
          <Clock size={48} color={isDark ? "#ffffff40" : "#94a3b8"} />
          <Text className={`font-bold text-base mt-3 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            No transactions found
          </Text>
        </View>
      ) : (
        <View className="gap-y-4">
          {filteredTransactions.map((txn) => (
            <View 
              key={txn.transaction_id} 
              className={`border rounded-3xl p-5 shadow-lg ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className={`flex-row justify-between items-start mb-4 border-b pb-4 ${
                isDark ? 'border-white/10' : 'border-neutral-200'
              }`}>
                <View>
                  <Text className={`text-xs mb-1 font-semibold uppercase tracking-wider ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>
                    {txn.transaction_type ? txn.transaction_type.replace('_', ' ') : 'Payment'}
                  </Text>
                  <Text className="text-xl font-black text-emerald-500">
                    {formatCurrency(txn.amount)}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1 bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/30">
                  {getStatusIcon(txn.status)}
                  <Text className="text-emerald-500 font-black text-xs capitalize ml-1">
                    {txn.status?.replace('_', ' ')}
                  </Text>
                </View>
              </View>

              <View className="gap-y-1 mb-4">
                <Text className={`font-bold text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  {txn.tenant_name || 'Tenant'}
                </Text>
                <Text className={`text-xs ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>
                  {txn.property_title} • Unit {txn.room_number || '1'}
                </Text>
                <Text className={`text-xs mt-1 ${isDark ? 'text-white/40' : 'text-neutral-400'}`}>
                  {formatDate(txn.created_at)} • via {txn.payment_method || 'M-Pesa'}
                </Text>
              </View>

              {txn.status === 'pending_verification' && (
                <TouchableOpacity 
                  onPress={() => handleVerify(txn.transaction_id)}
                  className="bg-emerald-600 py-2.5 rounded-xl items-center justify-center mt-2 shadow-md active:scale-95"
                >
                  <Text className="text-white font-black text-xs">Verify Payment</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
