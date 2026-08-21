import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { transactionsAPI } from '../../../services/api';
import { Clock, Plus, Search, CheckCircle, XCircle, ShieldCheck, Download, Smartphone } from 'lucide-react-native';

export default function TransactionsScreen() {
  const { isAdmin, isAgent } = useAuth();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await transactionsAPI.getAll({});
      setTransactions(res.data);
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

  const filteredTransactions = transactions.filter(txn =>
    txn.receipt_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    txn.tenant_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    txn.property_title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle size={16} color="#1E3A2F" />;
      case 'pending': return <Clock size={16} color="#eab308" />;
      case 'pending_verification': return <ShieldCheck size={16} color="#3b82f6" />;
      case 'failed': return <XCircle size={16} color="#ef4444" />;
      default: return <Clock size={16} color="#ffffff60" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-[#1E3A2F]';
      case 'pending': return 'text-yellow-500';
      case 'pending_verification': return 'text-blue-500';
      case 'failed': return 'text-red-500';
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
          <Text className="text-3xl font-bold text-white">Transactions</Text>
          <Text className="text-white/60 mt-1">Manage rent & payments</Text>
        </View>
        <TouchableOpacity className="bg-[#1E3A2F] flex-row items-center px-4 py-2 rounded-xl">
          <Plus size={20} color="#fff" />
          <Text className="text-white font-bold ml-2">Collect</Text>
        </TouchableOpacity>
      </View>

      <View className="bg-white/10 rounded-xl px-4 py-3 flex-row items-center mb-6">
        <Search size={20} color="#ffffff60" />
        <TextInput 
          className="flex-1 ml-3 text-white"
          placeholder="Search receipt, tenant, property..."
          placeholderTextColor="#ffffff60"
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1E3A2F" className="mt-10" />
      ) : filteredTransactions.length === 0 ? (
        <View className="items-center justify-center mt-10">
          <Text className="text-white/60 text-lg">No transactions found</Text>
        </View>
      ) : (
        <View className="gap-y-4">
          {filteredTransactions.map((txn) => (
            <View key={txn.transaction_id} className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <View className="flex-row justify-between items-start mb-3 border-b border-white/10 pb-3">
                <View>
                  <Text className="text-white/60 text-xs mb-1 font-mono">{txn.receipt_number}</Text>
                  <Text className="text-lg font-bold text-white">{formatCurrency(txn.amount)}</Text>
                </View>
                <View className="items-end">
                  <View className="flex-row items-center gap-1 mb-1">
                    {getStatusIcon(txn.status)}
                    <Text className={`font-bold text-xs capitalize ${getStatusColor(txn.status)}`}>
                      {txn.status.replace('_', ' ')}
                    </Text>
                  </View>
                  <Text className="text-white/40 text-xs">{formatDate(txn.created_at)}</Text>
                </View>
              </View>

              <View className="mb-4">
                <Text className="text-white font-medium">{txn.property_title}</Text>
                <Text className="text-white/60 text-sm">{txn.tenant_name}</Text>
              </View>

              <View className="flex-row justify-between items-center mb-4 bg-black/20 p-2 rounded-lg">
                <View>
                  <Text className="text-white/40 text-xs uppercase tracking-widest">Type</Text>
                  <Text className="text-white capitalize">{txn.transaction_type.replace('_', ' ')}</Text>
                </View>
                <View className="items-end">
                  <Text className="text-white/40 text-xs uppercase tracking-widest">Method</Text>
                  <View className="flex-row items-center">
                    <Smartphone size={12} color="#1E3A2F" className="mr-1" />
                    <Text className="text-white capitalize">{txn.payment_method}</Text>
                  </View>
                </View>
              </View>

              <View className="flex-row gap-2">
                <TouchableOpacity className="flex-1 bg-white/10 py-2 rounded-xl flex-row items-center justify-center">
                  <Download size={16} color="#fff" />
                  <Text className="text-white font-bold ml-2 text-xs">Receipt</Text>
                </TouchableOpacity>
                {txn.status !== 'completed' && txn.status !== 'failed' && (
                  <TouchableOpacity 
                    onPress={() => handleVerify(txn.transaction_id)}
                    className="flex-1 bg-[#1E3A2F]/20 py-2 rounded-xl items-center justify-center"
                  >
                    <Text className="text-[#1E3A2F] font-bold text-xs">Verify</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
