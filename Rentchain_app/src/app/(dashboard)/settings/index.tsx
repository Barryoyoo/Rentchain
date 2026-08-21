import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert, Modal } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { authAPI, settingsAPI } from '../../../services/api';
import { User, Building2, DollarSign, Globe, Lock, ShieldCheck, QrCode } from 'lucide-react-native';

export default function SettingsScreen() {
  const { user, checkAuth, isAdmin, isSuper } = useAuth();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'account' | 'agency' | 'billing' | 'system'>('account');
  
  // Account State
  const [passwordState, setPasswordState] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  
  // Agency/System State
  const [agencySettings, setAgencySettings] = useState({
    name: '', email: '', phone: '', address: '', mpesa_till: '', mpesa_paybill: ''
  });
  const [systemSettings, setSystemSettings] = useState({
    site_name: '', support_email: '', support_phone: '', platform_fee: '0'
  });

  useEffect(() => {
    if (isAdmin && (activeTab === 'agency' || activeTab === 'billing')) fetchAgencySettings();
    if (isSuper && activeTab === 'system') fetchSystemSettings();
  }, [activeTab, isAdmin, isSuper]);

  const fetchAgencySettings = async () => {
    try {
      setLoading(true);
      const res = await settingsAPI.getAgency(user?.company_id);
      setAgencySettings({
        name: res.data.name || '',
        email: res.data.contact_email || '',
        phone: res.data.contact_phone || '',
        address: res.data.address || '',
        mpesa_till: res.data.mpesa_till || '',
        mpesa_paybill: res.data.mpesa_paybill || ''
      });
    } catch (err) {
      console.error(err);
    } finally { setLoading(false); }
  };

  const fetchSystemSettings = async () => {
    try {
      setLoading(true);
      const res = await settingsAPI.getSystem();
      setSystemSettings({
        ...res.data,
        platform_fee: res.data.platform_fee?.toString() || '0'
      });
    } catch (err) {
      console.error(err);
    } finally { setLoading(false); }
  };

  const handleUpdateAgency = async () => {
    try {
      setLoading(true);
      await settingsAPI.updateAgency({
        ...agencySettings,
        contact_email: agencySettings.email,
        contact_phone: agencySettings.phone
      });
      Alert.alert('Success', 'Agency settings updated');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Update failed');
    } finally { setLoading(false); }
  };

  const handleUpdateSystem = async () => {
    try {
      setLoading(true);
      await settingsAPI.updateSystem({
        ...systemSettings,
        platform_fee: parseFloat(systemSettings.platform_fee)
      });
      Alert.alert('Success', 'System parameters updated');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Update failed');
    } finally { setLoading(false); }
  };

  const handleChangePassword = async () => {
    if (passwordState.newPassword !== passwordState.confirmPassword) return Alert.alert('Error', 'Passwords do not match');
    try {
      setLoading(true);
      await authAPI.changePassword({ currentPassword: passwordState.currentPassword, newPassword: passwordState.newPassword });
      Alert.alert('Success', 'Password updated');
      setPasswordState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) { 
      Alert.alert('Error', err.response?.data?.detail || 'Password update failed'); 
    } finally { setLoading(false); }
  };

  return (
    <ScrollView className="flex-1 bg-black px-4 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="mb-6">
        <Text className="text-3xl font-bold text-white">Configuration Hub</Text>
        <Text className="text-white/60 mt-1">Identity & platform preferences</Text>
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-6 h-12" contentContainerStyle={{ gap: 8 }}>
        <TouchableOpacity 
          onPress={() => setActiveTab('account')}
          className={`px-4 py-2 rounded-xl flex-row items-center h-10 ${activeTab === 'account' ? 'bg-[#1E3A2F]/20 border border-[#1E3A2F]' : 'bg-white/5 border border-white/10'}`}
        >
          <User size={16} color={activeTab === 'account' ? '#1E3A2F' : '#ffffff60'} />
          <Text className={`ml-2 font-bold ${activeTab === 'account' ? 'text-[#1E3A2F]' : 'text-white/60'}`}>Account</Text>
        </TouchableOpacity>

        {isAdmin && (
          <TouchableOpacity 
            onPress={() => setActiveTab('agency')}
            className={`px-4 py-2 rounded-xl flex-row items-center h-10 ${activeTab === 'agency' ? 'bg-[#1E3A2F]/20 border border-[#1E3A2F]' : 'bg-white/5 border border-white/10'}`}
          >
            <Building2 size={16} color={activeTab === 'agency' ? '#1E3A2F' : '#ffffff60'} />
            <Text className={`ml-2 font-bold ${activeTab === 'agency' ? 'text-[#1E3A2F]' : 'text-white/60'}`}>Agency</Text>
          </TouchableOpacity>
        )}

        {isAdmin && (
          <TouchableOpacity 
            onPress={() => setActiveTab('billing')}
            className={`px-4 py-2 rounded-xl flex-row items-center h-10 ${activeTab === 'billing' ? 'bg-[#1E3A2F]/20 border border-[#1E3A2F]' : 'bg-white/5 border border-white/10'}`}
          >
            <DollarSign size={16} color={activeTab === 'billing' ? '#1E3A2F' : '#ffffff60'} />
            <Text className={`ml-2 font-bold ${activeTab === 'billing' ? 'text-[#1E3A2F]' : 'text-white/60'}`}>Billing</Text>
          </TouchableOpacity>
        )}

        {isSuper && (
          <TouchableOpacity 
            onPress={() => setActiveTab('system')}
            className={`px-4 py-2 rounded-xl flex-row items-center h-10 ${activeTab === 'system' ? 'bg-[#1E3A2F]/20 border border-[#1E3A2F]' : 'bg-white/5 border border-white/10'}`}
          >
            <Globe size={16} color={activeTab === 'system' ? '#1E3A2F' : '#ffffff60'} />
            <Text className={`ml-2 font-bold ${activeTab === 'system' ? 'text-[#1E3A2F]' : 'text-white/60'}`}>System</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Content */}
      {activeTab === 'account' && (
        <View className="gap-y-6">
          <View className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <View className="flex-row items-center mb-4">
              <User size={20} color="#1E3A2F" />
              <Text className="text-white font-bold ml-2">Personal Profile</Text>
            </View>
            <View className="gap-y-4">
              <View>
                <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Full Name</Text>
                <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={user?.name || ''} editable={false} />
              </View>
              <View>
                <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Email Address</Text>
                <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={user?.email || ''} editable={false} />
              </View>
              <View>
                <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Linked Agency</Text>
                <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={user?.company_id || 'System Native'} editable={false} />
              </View>
            </View>
          </View>

          <View className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <View className="flex-row items-center mb-4">
              <Lock size={20} color="#1E3A2F" />
              <Text className="text-white font-bold ml-2">Security Keys</Text>
            </View>
            <View className="gap-y-4">
              <View>
                <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Current Password</Text>
                <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" secureTextEntry value={passwordState.currentPassword} onChangeText={(t) => setPasswordState(p => ({...p, currentPassword: t}))} />
              </View>
              <View>
                <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">New Password</Text>
                <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" secureTextEntry value={passwordState.newPassword} onChangeText={(t) => setPasswordState(p => ({...p, newPassword: t}))} />
              </View>
              <View>
                <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Confirm Password</Text>
                <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" secureTextEntry value={passwordState.confirmPassword} onChangeText={(t) => setPasswordState(p => ({...p, confirmPassword: t}))} />
              </View>
              <TouchableOpacity onPress={handleChangePassword} disabled={loading} className="bg-[#1E3A2F] p-3 rounded-xl items-center">
                <Text className="text-white font-bold">Update Credentials</Text>
              </TouchableOpacity>
            </View>
          </View>

        </View>
      )}

      {activeTab === 'agency' && isAdmin && (
        <View className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <View className="flex-row items-center mb-4">
            <Building2 size={20} color="#1E3A2F" />
            <Text className="text-white font-bold ml-2">Agency Foundation</Text>
          </View>
          <View className="gap-y-4">
            <View>
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Agency Name</Text>
              <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={agencySettings.name} onChangeText={(t) => setAgencySettings(p => ({...p, name: t}))} />
            </View>
            <View>
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Official Email</Text>
              <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={agencySettings.email} onChangeText={(t) => setAgencySettings(p => ({...p, email: t}))} keyboardType="email-address" />
            </View>
            <View>
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Support Phone</Text>
              <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={agencySettings.phone} onChangeText={(t) => setAgencySettings(p => ({...p, phone: t}))} keyboardType="phone-pad" />
            </View>
            <View>
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Physical Address</Text>
              <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={agencySettings.address} onChangeText={(t) => setAgencySettings(p => ({...p, address: t}))} />
            </View>
            <TouchableOpacity onPress={handleUpdateAgency} disabled={loading} className="bg-[#1E3A2F] p-3 rounded-xl items-center mt-2">
              <Text className="text-white font-bold">Save Business Profile</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {activeTab === 'billing' && isAdmin && (
        <View className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <View className="flex-row items-center mb-4">
            <DollarSign size={20} color="#1E3A2F" />
            <Text className="text-white font-bold ml-2">M-Pesa Collections</Text>
          </View>
          <View className="gap-y-4">
            <View>
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">M-Pesa Till Number</Text>
              <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={agencySettings.mpesa_till} onChangeText={(t) => setAgencySettings(p => ({...p, mpesa_till: t}))} keyboardType="number-pad" />
            </View>
            <View>
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">M-Pesa Paybill</Text>
              <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={agencySettings.mpesa_paybill} onChangeText={(t) => setAgencySettings(p => ({...p, mpesa_paybill: t}))} keyboardType="number-pad" />
            </View>
            <TouchableOpacity onPress={handleUpdateAgency} disabled={loading} className="bg-[#1E3A2F] p-3 rounded-xl items-center mt-2">
              <Text className="text-white font-bold">Save Billing Config</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {activeTab === 'system' && isSuper && (
        <View className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <View className="flex-row items-center mb-4">
            <Globe size={20} color="#1E3A2F" />
            <Text className="text-white font-bold ml-2">Global Platform Config</Text>
          </View>
          <View className="gap-y-4">
            <View>
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Platform Name</Text>
              <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={systemSettings.site_name} onChangeText={(t) => setSystemSettings(p => ({...p, site_name: t}))} />
            </View>
            <View>
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Support Email</Text>
              <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={systemSettings.support_email} onChangeText={(t) => setSystemSettings(p => ({...p, support_email: t}))} />
            </View>
            <View>
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Support Phone</Text>
              <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={systemSettings.support_phone} onChangeText={(t) => setSystemSettings(p => ({...p, support_phone: t}))} />
            </View>
            <View>
              <Text className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Revenue Fee (%)</Text>
              <TextInput className="bg-black/40 border border-white/10 text-white p-3 rounded-xl" value={systemSettings.platform_fee} onChangeText={(t) => setSystemSettings(p => ({...p, platform_fee: t}))} keyboardType="numeric" />
            </View>
            <TouchableOpacity onPress={handleUpdateSystem} disabled={loading} className="bg-[#1E3A2F] p-3 rounded-xl items-center mt-2">
              <Text className="text-white font-bold">Apply Global Changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

    </ScrollView>
  );
}
