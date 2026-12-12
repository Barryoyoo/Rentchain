import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { verificationsAPI, propertiesAPI } from '../../../services/api';
import { ShieldCheck, Clock, CheckCircle, XCircle, Link as LinkIcon, Info } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';

export default function VerificationsScreen() {
  const { isAdmin, isAgent } = useAuth();
  const { isDark } = useAppTheme();
  const [verifications, setVerifications] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [verificationsRes, propertiesRes] = await Promise.all([
        verificationsAPI.getAll({}),
        propertiesAPI.getAll({}),
      ]);
      const rawV = verificationsRes?.data;
      const vList = Array.isArray(rawV) ? rawV : (Array.isArray(rawV?.data) ? rawV.data : []);
      setVerifications(vList);

      const rawP = propertiesRes?.data;
      const pList = Array.isArray(rawP) ? rawP : (Array.isArray(rawP?.data) ? rawP.data : (Array.isArray(rawP?.properties) ? rawP.properties : []));
      setProperties(pList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    Alert.alert(
      `${action === 'approve' ? 'Approve' : 'Reject'} Verification`,
      `Are you sure you want to ${action} this title deed?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: action === 'approve' ? 'Approve' : 'Reject', 
          style: action === 'approve' ? 'default' : 'destructive',
          onPress: async () => {
            try {
              if (action === 'approve') {
                await verificationsAPI.approve(id);
                Alert.alert('Success', 'Verification approved and blockchain hash generated');
              } else {
                await verificationsAPI.reject(id);
                Alert.alert('Success', 'Verification rejected');
              }
              fetchData();
            } catch (err) {
              Alert.alert('Error', 'Failed to process verification');
            }
          }
        }
      ]
    );
  };

  const copyToClipboard = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert('Copied', 'Hash copied to clipboard');
  };

  const getPropertyTitle = (propertyId: string) => {
    const list = Array.isArray(properties) ? properties : [];
    const property = list.find(p => p.property_id === propertyId);
    return property?.title || 'Unknown Property';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified': return <CheckCircle size={16} color="#10B981" />;
      case 'pending': return <Clock size={16} color="#eab308" />;
      case 'rejected': return <XCircle size={16} color="#ef4444" />;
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
      <View className="mb-6">
        <Text className={`text-3xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
          Verifications
        </Text>
        <Text className={`${isDark ? 'text-white/60' : 'text-neutral-500'} mt-1 text-sm`}>
          Property title deed and blockchain registration
        </Text>
      </View>

      {/* Info Card */}
      <View className={`border rounded-2xl p-4 flex-row items-start mb-6 ${
        isDark ? 'bg-emerald-500/10 border-emerald-500/25' : 'bg-emerald-50 border-emerald-200'
      }`}>
        <View className="p-2 rounded-xl mr-3 bg-emerald-500/20">
          <ShieldCheck size={20} color="#10B981" />
        </View>
        <View className="flex-1">
          <Text className={`font-black mb-1 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Blockchain Verification
          </Text>
          <Text className={`text-xs leading-relaxed ${isDark ? 'text-white/70' : 'text-neutral-600'}`}>
            Property verification hashes are written to the ledger for immutable audit trail.
          </Text>
        </View>
      </View>

      {/* List */}
      {loading ? (
        <ActivityIndicator size="large" color="#10B981" className="mt-10" />
      ) : verifications.length === 0 ? (
        <View className={`items-center justify-center mt-6 p-8 border border-dashed rounded-3xl ${
          isDark ? 'border-white/15 bg-neutral-900/50' : 'border-neutral-200 bg-white'
        }`}>
          <ShieldCheck size={48} color={isDark ? "#ffffff40" : "#94a3b8"} />
          <Text className={`font-bold text-base mt-3 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            No verifications found
          </Text>
        </View>
      ) : (
        <View className="gap-y-4">
          {(Array.isArray(verifications) ? verifications : []).map((verification) => (
            <View 
              key={verification.verification_id} 
              className={`border rounded-3xl p-5 shadow-lg ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className={`flex-row justify-between items-start mb-4 border-b pb-4 ${
                isDark ? 'border-white/10' : 'border-neutral-200'
              }`}>
                <View className="flex-1 pr-2">
                  <Text className={`text-[10px] uppercase font-bold tracking-widest mb-1 ${
                    isDark ? 'text-white/50' : 'text-neutral-500'
                  }`}>Property</Text>
                  <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                    {getPropertyTitle(verification.property_id)}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1 bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/30">
                  {getStatusIcon(verification.status)}
                  <Text className="text-emerald-500 font-bold text-xs capitalize ml-1">
                    {verification.status}
                  </Text>
                </View>
              </View>

              <View className="mb-4">
                <Text className={`text-[10px] uppercase font-bold tracking-widest mb-1 ${
                  isDark ? 'text-white/50' : 'text-neutral-500'
                }`}>Title Deed #</Text>
                <Text className={`font-mono text-xs px-2.5 py-1.5 rounded-xl self-start border ${
                  isDark ? 'bg-black/50 text-white border-white/10' : 'bg-neutral-100 text-neutral-900 border-neutral-200'
                }`}>
                  {verification.title_deed_number || 'N/A'}
                </Text>
              </View>

              {verification.blockchain_hash && (
                <View className="mb-4">
                  <Text className={`text-[10px] uppercase font-bold tracking-widest mb-1 ${
                    isDark ? 'text-white/50' : 'text-neutral-500'
                  }`}>Cryptographic Ledger Proof</Text>
                  <TouchableOpacity 
                    onPress={() => copyToClipboard(verification.blockchain_hash)}
                    className={`flex-row items-center justify-between p-2.5 rounded-xl border ${
                      isDark ? 'bg-white/5 border-white/10' : 'bg-neutral-50 border-neutral-200'
                    }`}
                  >
                    <Text className="text-emerald-500 font-medium text-xs flex-1 mr-2" numberOfLines={1}>
                      Immutable Public Record • Verified
                    </Text>
                    <LinkIcon size={14} color="#10B981" />
                  </TouchableOpacity>
                </View>
              )}

              {isAdmin && verification.status === 'pending' && (
                <View className="flex-row gap-2 pt-3 border-t border-white/10">
                  <TouchableOpacity 
                    onPress={() => handleAction(verification.verification_id, 'approve')}
                    className="flex-1 bg-emerald-600 py-2.5 rounded-xl flex-row items-center justify-center active:scale-95 shadow-md"
                  >
                    <CheckCircle size={16} color="#fff" />
                    <Text className="text-white font-bold ml-1.5 text-xs">Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    onPress={() => handleAction(verification.verification_id, 'reject')}
                    className="flex-1 bg-red-500/15 border border-red-500/30 py-2.5 rounded-xl flex-row items-center justify-center active:scale-95"
                  >
                    <XCircle size={16} color="#ef4444" />
                    <Text className="text-red-500 font-bold ml-1.5 text-xs">Reject</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
