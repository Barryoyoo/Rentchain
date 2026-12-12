import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert, Share } from 'react-native';
import { transactionsAPI, analyticsAPI, tenantsAPI } from '../../../services/api';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { DollarSign, Smartphone, Info, Receipt, CheckCircle, Clock, XCircle, Download } from 'lucide-react-native';

export default function RentPaymentScreen() {
  const { isDark } = useAppTheme();
  const { isTenant } = useAuth();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [agreementAccepted, setAgreementAccepted] = useState(true);
  const [acceptingAgreement, setAcceptingAgreement] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [txnsRes, analyticsRes, tenantRes] = await Promise.all([
        transactionsAPI.getMyTransactions(),
        analyticsAPI.getDashboard(),
        isTenant ? tenantsAPI.getMe().catch(() => ({ data: null })) : Promise.resolve({ data: null })
      ]);
      const rawTxns = txnsRes?.data;
      const tList = Array.isArray(rawTxns) ? rawTxns : (Array.isArray(rawTxns?.data) ? rawTxns.data : (Array.isArray(rawTxns?.transactions) ? rawTxns.transactions : []));
      setTransactions(tList);
      setAnalytics(analyticsRes.data);
      if (tenantRes?.data) {
        setAgreementAccepted(tenantRes.data.agreement_accepted !== false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAcceptAgreement = async () => {
    try {
      setAcceptingAgreement(true);
      await tenantsAPI.acceptAgreement();
      Alert.alert('Agreement Accepted', 'Your digital tenancy agreement has been officially accepted. You may now proceed with rent payments.');
      setAgreementAccepted(true);
      fetchData();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to accept agreement');
    } finally {
      setAcceptingAgreement(false);
    }
  };

  const handleSTKPush = async () => {
    if (!agreementAccepted) {
      return Alert.alert('Agreement Required', 'Please accept your lease agreement before making payments.');
    }
    if (!phoneNumber) return Alert.alert('Notice', 'Please enter your phone number.');
    setPaying(true);
    try {
      await transactionsAPI.payReal({ amount: analytics?.overview?.balance || 0, phone: phoneNumber });
      Alert.alert('STK Push Initiated', `Prompt dispatched to ${phoneNumber}. Please complete payment with your PIN.`);
      setPhoneNumber('');
      fetchData();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'STK Push could not be initiated.');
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

  const handleViewReceipt = async (txn: any) => {
    const formattedAmount = formatCurrency(txn.amount);
    const date = formatDate(txn.created_at);
    const receiptContent = `=============================
TENNA OFFICIAL RECEIPT
=============================
Receipt No: ${txn.receipt_number || 'N/A'}
Date: ${date}
Amount: ${formattedAmount}
Type: ${(txn.transaction_type || 'Rent').toUpperCase()}
Status: ${(txn.status || 'Completed').toUpperCase()}
Reference: ${txn.mpesa_receipt_number || txn.transaction_id || 'VERIFIED'}
Tenant: ${txn.tenant_name || 'Resident'}
=============================
Powered by Tenna Smart Real Estate`;

    Alert.alert(
      'Payment Receipt',
      `Amount: ${formattedAmount}\nDate: ${date}\nType: ${(txn.transaction_type || 'Rent').toUpperCase()}\nStatus: ${txn.status}`,
      [
        { text: 'Close', style: 'cancel' },
        { 
          text: 'Share / Save', 
          onPress: async () => {
            try {
              await Share.share({
                title: 'Tenna Payment Receipt',
                message: receiptContent,
              });
            } catch (e) {
              console.error(e);
            }
          }
        }
      ]
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle size={13} color={isDark ? "#A3C9B6" : "#1E3A2F"} />;
      case 'pending': return <Clock size={13} color="#eab308" />;
      case 'failed': return <XCircle size={13} color="#ef4444" />;
      default: return <Clock size={13} color={isDark ? "#8C9B93" : "#637069"} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]';
      case 'pending': return 'text-yellow-500';
      case 'failed': return 'text-red-500';
      default: return isDark ? 'text-[#8C9B93]' : 'text-[#637069]';
    }
  };

  if (loading) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
        <ActivityIndicator size="large" color="#1E3A2F" />
      </View>
    );
  }

  const overview = analytics?.overview || {};

  return (
    <ScrollView 
      className={`flex-1 px-5 pt-5 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-5">
        <Text className={`text-xl font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>Rent & Payments</Text>
        <Text className={`text-xs mt-0.5 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Manage rent payments and statements</Text>
      </View>

      <View className={`border rounded-2xl p-5 mb-5 items-center ${
        isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
      }`}>
        <View className={`w-10 h-10 rounded-xl items-center justify-center mb-3 ${
          isDark ? 'bg-[#1E3A2F]/40' : 'bg-[#1E3A2F]/10'
        }`}>
          <DollarSign size={20} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
        </View>
        <Text className={`text-3xl font-bold mb-1 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
          {formatCurrency(overview.balance || 0)}
        </Text>
        <Text className={`text-[10px] uppercase font-semibold tracking-wider ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
          Outstanding Balance
        </Text>

        {!agreementAccepted ? (
          <View className="w-full mt-6 p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 items-center">
            <Info size={24} color="#f59e0b" />
            <Text className={`font-bold text-sm mt-2 text-center ${isDark ? 'text-white' : 'text-neutral-900'}`}>
              Lease Agreement Acceptance Required
            </Text>
            <Text className={`text-xs text-center mt-1 mb-3.5 ${isDark ? 'text-amber-200/80' : 'text-amber-800'}`}>
              You must review and accept your lease agreement before you can initiate rent payments.
            </Text>
            <TouchableOpacity
              onPress={handleAcceptAgreement}
              disabled={acceptingAgreement}
              className="w-full py-3.5 rounded-xl bg-amber-600 flex-row items-center justify-center active:scale-95"
            >
              {acceptingAgreement ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text className="text-white font-bold text-xs">Accept Lease Agreement</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View className="w-full mt-6">
            <Text className={`text-xs font-medium mb-1.5 ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
              M-Pesa Phone Number
            </Text>
            <TextInput
              className={`border rounded-xl p-3 text-sm mb-3.5 ${
                isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
              }`}
              placeholder="0712 345 678"
              placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
            />
            
            <TouchableOpacity 
              onPress={handleSTKPush}
              disabled={paying || overview.balance <= 0 || !phoneNumber}
              className={`w-full py-3.5 rounded-xl flex-row justify-center items-center ${
                paying || overview.balance <= 0 || !phoneNumber 
                  ? isDark ? 'bg-[#181F1C] opacity-50' : 'bg-[#E4E9E5] opacity-50'
                  : 'bg-[#1E3A2F] border border-[#2D5A47]'
              }`}
            >
              {paying ? (
                <ActivityIndicator size="small" color="#F0F5F2" />
              ) : (
                <View className="flex-row items-center">
                  <Smartphone size={16} color="#F0F5F2" />
                  <Text className="font-bold text-sm text-[#F0F5F2] ml-2">
                    Pay via M-Pesa
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        )}

        <View className={`w-full mt-4 p-3 rounded-xl flex-row items-start border ${
          isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
        }`}>
          <Info size={14} color={isDark ? "#A3C9B6" : "#1E3A2F"} className="mt-0.5 mr-2" />
          <View className="flex-1">
            <Text className={`text-[11px] font-semibold mb-0.5 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>Payment Schedule</Text>
            <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Rent is due on the 5th of each month.</Text>
          </View>
        </View>
      </View>

      {(() => {
        const txList = Array.isArray(transactions) ? transactions : [];
        return (
          <>
            <View className="mb-3 flex-row justify-between items-center">
              <Text className={`text-sm font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>Payment History</Text>
              <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>{txList.length} Records</Text>
            </View>

            {txList.length === 0 ? (
              <View className={`rounded-xl p-6 items-center justify-center border ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}>
                <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>No transaction records found.</Text>
              </View>
            ) : (
              <View className="gap-y-2.5">
                {txList.map((txn) => (
            <View 
              key={txn.transaction_id} 
              className={`border rounded-xl p-3.5 flex-row items-center justify-between ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <View className="flex-1">
                <View className="flex-row items-center gap-1 mb-0.5">
                  <Receipt size={11} color={isDark ? "#8C9B93" : "#637069"} />
                  <Text className={`text-[10px] font-medium ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Official Receipt</Text>
                </View>
                <Text className={`font-bold text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>{formatCurrency(txn.amount)}</Text>
                <View className="flex-row items-center gap-1.5 mt-0.5">
                  <Text className={`text-[10px] capitalize ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>{txn.transaction_type}</Text>
                  <Text className={`text-[10px] ${isDark ? 'text-[#5C6B63]' : 'text-[#94A39B]'}`}>•</Text>
                  <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>{formatDate(txn.created_at)}</Text>
                </View>
              </View>
              
              <View className="items-end">
                <View className="flex-row items-center gap-1 mb-2">
                  {getStatusIcon(txn.status)}
                  <Text className={`font-medium text-[10px] capitalize ${getStatusColor(txn.status)}`}>
                    {txn.status}
                  </Text>
                </View>
                <TouchableOpacity 
                  onPress={() => handleViewReceipt(txn)}
                  className={`px-2.5 py-1 rounded-md flex-row items-center border ${
                  isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                }`}>
                  <Download size={10} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                  <Text className={`font-bold text-[9px] ml-1 ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>RECEIPT</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
    </>
  );
})()}
    </ScrollView>
  );
}
