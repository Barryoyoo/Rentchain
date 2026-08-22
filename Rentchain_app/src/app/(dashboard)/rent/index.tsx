import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert } from 'react-native';
import { transactionsAPI, analyticsAPI } from '../../../services/api';
import { DollarSign, Smartphone, Info, Receipt, CheckCircle, Clock, XCircle, Download } from 'lucide-react-native';

export default function RentPaymentScreen() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [txnsRes, analyticsRes] = await Promise.all([
        transactionsAPI.getMyTransactions(),
        analyticsAPI.getDashboard()
      ]);
      setTransactions(txnsRes.data);
      setAnalytics(analyticsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSTKPush = async () => {
    if (!phoneNumber) return Alert.alert('Error', 'Please enter a phone number');
    setPaying(true);
    try {
      await transactionsAPI.payReal({ amount: analytics?.overview?.balance || 0, phone: phoneNumber });
      Alert.alert('Success', `STK Push initiated to ${phoneNumber}. Please enter your M-Pesa PIN.`);
      setPhoneNumber('');
      fetchData();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'STK Push failed. Please try again.');
    } finally {
      setPaying(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `KES ${amount.toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle size={14} color="#10B981" />;
      case 'pending': return <Clock size={14} color="#eab308" />;
      case 'failed': return <XCircle size={14} color="#ef4444" />;
      default: return <Clock size={14} color="#ffffff60" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-[#10B981]';
      case 'pending': return 'text-yellow-500';
      case 'failed': return 'text-red-500';
      default: return 'text-white/60';
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  const overview = analytics?.overview || {};

  return (
    <ScrollView className="flex-1 bg-black px-4 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="mb-6">
        <Text className="text-3xl font-bold text-white">Pay My Rent</Text>
        <Text className="text-white/60 mt-1">Manage payments & history</Text>
      </View>

      <View className="bg-[#10B981]/10 border border-[#10B981]/20 rounded-2xl p-6 mb-6 items-center">
        <View className="bg-[#10B981]/20 p-3 rounded-full mb-4">
          <DollarSign size={24} color="#10B981" />
        </View>
        <Text className="text-4xl font-bold text-white mb-1">
          {formatCurrency(overview.balance || 0)}
        </Text>
        <Text className="text-white/60 text-xs uppercase tracking-widest font-bold">
          Outstanding Balance
        </Text>

        <View className="w-full mt-8">
          <Text className="text-white/80 text-sm mb-2 font-bold">M-Pesa Phone Number</Text>
          <TextInput
            className="bg-white/10 border border-white/20 text-white p-4 rounded-xl text-lg tracking-wider mb-4"
            placeholder="0712 345 678"
            placeholderTextColor="#ffffff50"
            keyboardType="phone-pad"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
          />
          
          <TouchableOpacity 
            onPress={handleSTKPush}
            disabled={paying || overview.balance <= 0 || !phoneNumber}
            className={`w-full py-4 rounded-xl flex-row justify-center items-center ${paying || overview.balance <= 0 || !phoneNumber ? 'bg-white/10' : 'bg-[#10B981]'}`}
          >
            {paying ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Smartphone size={20} color={paying || overview.balance <= 0 || !phoneNumber ? '#ffffff50' : '#fff'} />
                <Text className={`font-bold ml-2 ${paying || overview.balance <= 0 || !phoneNumber ? 'text-white/50' : 'text-white'}`}>
                  Pay via M-Pesa
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View className="bg-white/5 w-full mt-6 p-4 rounded-xl flex-row items-start">
          <Info size={16} color="#10B981" className="mt-0.5 mr-3" />
          <View className="flex-1">
            <Text className="text-white text-xs font-bold mb-1">Payment Deadlines</Text>
            <Text className="text-white/60 text-[10px]">Rent is due by the 5th of every month. Late payments may attract a penalty fee.</Text>
          </View>
        </View>
      </View>

      <View className="mb-4 flex-row justify-between items-center">
        <Text className="text-xl font-bold text-white">History</Text>
        <Text className="text-white/60 text-xs font-bold">{transactions.length} Records</Text>
      </View>

      {transactions.length === 0 ? (
        <View className="bg-white/5 rounded-2xl p-8 items-center justify-center">
          <Text className="text-white/60 italic text-sm">No payment records found.</Text>
        </View>
      ) : (
        <View className="gap-y-3">
          {transactions.map((txn) => (
            <View key={txn.transaction_id} className="bg-white/5 border border-white/10 rounded-xl p-4 flex-row items-center justify-between">
              <View className="flex-1">
                <View className="flex-row items-center gap-1 mb-1">
                  <Receipt size={12} color="#ffffff60" />
                  <Text className="text-white/60 text-[10px] font-mono">{txn.receipt_number}</Text>
                </View>
                <Text className="text-white font-bold mb-1">{formatCurrency(txn.amount)}</Text>
                <View className="flex-row items-center gap-2">
                  <Text className="text-white/40 text-[10px] capitalize">{txn.transaction_type}</Text>
                  <Text className="text-white/40 text-[10px]">•</Text>
                  <Text className="text-white/40 text-[10px]">{formatDate(txn.created_at)}</Text>
                </View>
              </View>
              
              <View className="items-end">
                <View className="flex-row items-center gap-1 mb-3">
                  {getStatusIcon(txn.status)}
                  <Text className={`font-bold text-[10px] capitalize ${getStatusColor(txn.status)}`}>
                    {txn.status}
                  </Text>
                </View>
                <TouchableOpacity className="bg-white/10 px-3 py-1.5 rounded-lg flex-row items-center">
                  <Download size={10} color="#10B981" />
                  <Text className="text-[#10B981] font-bold text-[10px] ml-1">RECEIPT</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
