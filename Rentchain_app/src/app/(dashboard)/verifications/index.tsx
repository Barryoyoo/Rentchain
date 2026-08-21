import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { verificationsAPI, propertiesAPI } from '../../../services/api';
import { ShieldCheck, Clock, CheckCircle, XCircle, Link as LinkIcon, Info } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';

export default function VerificationsScreen() {
  const { isAdmin, isAgent } = useAuth();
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
      setVerifications(verificationsRes.data);
      setProperties(propertiesRes.data);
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
    const property = properties.find(p => p.property_id === propertyId);
    return property?.title || 'Unknown Property';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified': return <CheckCircle size={16} color="#1E3A2F" />;
      case 'pending': return <Clock size={16} color="#eab308" />;
      case 'rejected': return <XCircle size={16} color="#ef4444" />;
      default: return <Clock size={16} color="#ffffff60" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'verified': return 'text-[#1E3A2F]';
      case 'pending': return 'text-yellow-500';
      case 'rejected': return 'text-red-500';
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
      <View className="mb-6">
        <Text className="text-3xl font-bold text-white">Verifications</Text>
        <Text className="text-white/60 mt-1">Blockchain property verification</Text>
      </View>

      <View className="bg-[#1E3A2F]/10 border border-[#1E3A2F]/20 rounded-xl p-4 flex-row items-start mb-6">
        <View className="bg-[#1E3A2F]/20 p-2 rounded-lg mr-3">
          <ShieldCheck size={20} color="#1E3A2F" />
        </View>
        <View className="flex-1">
          <Text className="font-bold text-white mb-1">Blockchain Verification</Text>
          <Text className="text-white/60 text-xs leading-relaxed">
            Once verified, a unique blockchain hash is generated for each property's title deed providing an immutable record of ownership.
          </Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1E3A2F" className="mt-10" />
      ) : verifications.length === 0 ? (
        <View className="bg-white/5 rounded-2xl p-8 items-center justify-center mt-4">
          <ShieldCheck size={48} color="#ffffff60" />
          <Text className="text-white/60 text-lg mt-4">No verifications found</Text>
        </View>
      ) : (
        <View className="gap-y-4">
          {verifications.map((verification) => (
            <View key={verification.verification_id} className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <View className="flex-row justify-between items-start mb-3 border-b border-white/10 pb-3">
                <View className="flex-1 pr-2">
                  <Text className="text-white/60 text-[10px] uppercase font-bold tracking-widest mb-1">Property</Text>
                  <Text className="font-bold text-white">{getPropertyTitle(verification.property_id)}</Text>
                </View>
                <View className="items-end">
                  <View className="flex-row items-center gap-1 mb-1">
                    {getStatusIcon(verification.verification_status)}
                    <Text className={`font-bold text-xs capitalize ${getStatusColor(verification.verification_status)}`}>
                      {verification.verification_status}
                    </Text>
                  </View>
                  <Text className="text-white/60 text-[10px]">{new Date(verification.verified_at || verification.created_at).toLocaleDateString()}</Text>
                </View>
              </View>

              <View className="mb-4">
                <Text className="text-white/60 text-[10px] uppercase font-bold tracking-widest mb-1">Title Deed</Text>
                <Text className="font-mono text-white bg-black/50 self-start px-2 py-1 rounded">{verification.title_deed_number}</Text>
              </View>

              {verification.blockchain_hash && (
                <View className="bg-black/40 p-3 rounded-lg flex-row items-center justify-between border border-white/5">
                  <View className="flex-1 mr-2">
                    <Text className="text-white/40 text-[10px] uppercase font-bold tracking-widest mb-1">Hash</Text>
                    <Text className="text-[#1E3A2F] font-mono text-xs" numberOfLines={1} ellipsizeMode="middle">
                      {verification.blockchain_hash}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => copyToClipboard(verification.blockchain_hash)} className="p-2 bg-white/10 rounded-lg">
                    <LinkIcon size={14} color="#1E3A2F" />
                  </TouchableOpacity>
                </View>
              )}

              {isAdmin && verification.verification_status === 'pending' && (
                <View className="flex-row gap-2 mt-4 pt-4 border-t border-white/10">
                  <TouchableOpacity 
                    onPress={() => handleAction(verification.verification_id, 'reject')}
                    className="flex-1 bg-red-500/20 py-2 rounded-xl flex-row items-center justify-center"
                  >
                    <XCircle size={14} color="#ef4444" />
                    <Text className="text-red-500 font-bold ml-1 text-xs">Reject</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    onPress={() => handleAction(verification.verification_id, 'approve')}
                    className="flex-1 bg-[#1E3A2F] py-2 rounded-xl flex-row items-center justify-center"
                  >
                    <CheckCircle size={14} color="#fff" />
                    <Text className="text-white font-bold ml-1 text-xs">Approve</Text>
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
