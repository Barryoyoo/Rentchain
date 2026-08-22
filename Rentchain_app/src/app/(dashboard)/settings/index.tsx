import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert, Modal } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { authAPI, settingsAPI } from '../../../services/api';
import { User, Building2, DollarSign, Globe, Lock, ShieldCheck, QrCode } from 'lucide-react-native';

export default function SettingsScreen() {
  const { user, checkAuth, isAdmin, isSuper } = useAuth();
  const { isDark } = useAppTheme();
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
    <ScrollView 
      className={`flex-1 px-4 pt-6 ${isDark ? 'bg-black' : 'bg-neutral-50'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
    >
      <View className="mb-6">
        <Text className={`text-3xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
          Configuration
        </Text>
        <Text className={`${isDark ? 'text-white/60' : 'text-neutral-500'} mt-1 text-sm`}>
          Identity, agency & account preferences
        </Text>
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-6 h-12" contentContainerStyle={{ gap: 8 }}>
        <TouchableOpacity 
          onPress={() => setActiveTab('account')}
          className={`px-4 py-2 rounded-2xl flex-row items-center h-10 border ${
            activeTab === 'account' 
              ? 'bg-emerald-600 border-emerald-400' 
              : isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200 shadow-sm'
          }`}
        >
          <User size={16} color={activeTab === 'account' ? '#fff' : isDark ? '#ffffff60' : '#64748b'} />
          <Text className={`ml-2 font-bold text-xs ${activeTab === 'account' ? 'text-white' : isDark ? 'text-white/60' : 'text-neutral-700'}`}>
            Account
          </Text>
        </TouchableOpacity>

        {isAdmin && (
          <TouchableOpacity 
            onPress={() => setActiveTab('agency')}
            className={`px-4 py-2 rounded-2xl flex-row items-center h-10 border ${
              activeTab === 'agency' 
                ? 'bg-emerald-600 border-emerald-400' 
                : isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200 shadow-sm'
            }`}
          >
            <Building2 size={16} color={activeTab === 'agency' ? '#fff' : isDark ? '#ffffff60' : '#64748b'} />
            <Text className={`ml-2 font-bold text-xs ${activeTab === 'agency' ? 'text-white' : isDark ? 'text-white/60' : 'text-neutral-700'}`}>
              Agency
            </Text>
          </TouchableOpacity>
        )}

        {isAdmin && (
          <TouchableOpacity 
            onPress={() => setActiveTab('billing')}
            className={`px-4 py-2 rounded-2xl flex-row items-center h-10 border ${
              activeTab === 'billing' 
                ? 'bg-emerald-600 border-emerald-400' 
                : isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200 shadow-sm'
            }`}
          >
            <DollarSign size={16} color={activeTab === 'billing' ? '#fff' : isDark ? '#ffffff60' : '#64748b'} />
            <Text className={`ml-2 font-bold text-xs ${activeTab === 'billing' ? 'text-white' : isDark ? 'text-white/60' : 'text-neutral-700'}`}>
              Billing
            </Text>
          </TouchableOpacity>
        )}

        {isSuper && (
          <TouchableOpacity 
            onPress={() => setActiveTab('system')}
            className={`px-4 py-2 rounded-2xl flex-row items-center h-10 border ${
              activeTab === 'system' 
                ? 'bg-emerald-600 border-emerald-400' 
                : isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200 shadow-sm'
            }`}
          >
            <Globe size={16} color={activeTab === 'system' ? '#fff' : isDark ? '#ffffff60' : '#64748b'} />
            <Text className={`ml-2 font-bold text-xs ${activeTab === 'system' ? 'text-white' : isDark ? 'text-white/60' : 'text-neutral-700'}`}>
              System
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Content */}
      {activeTab === 'account' && (
        <View className="gap-y-6">
          <View className={`border rounded-3xl p-5 shadow-lg ${
            isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
          }`}>
            <View className="flex-row items-center mb-4">
              <User size={20} color="#10B981" />
              <Text className={`font-black ml-2 text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                Personal Profile
              </Text>
            </View>
            <View className="gap-y-4">
              <View>
                <Text className={`text-xs font-bold uppercase tracking-widest mb-1 ${
                  isDark ? 'text-white/60' : 'text-neutral-500'
                }`}>Full Name</Text>
                <TextInput 
                  className={`p-3 rounded-xl font-medium border ${
                    isDark ? 'bg-black/40 border-white/10 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                  }`} 
                  value={user?.name || ''} 
                  editable={false} 
                />
              </View>
              <View>
                <Text className={`text-xs font-bold uppercase tracking-widest mb-1 ${
                  isDark ? 'text-white/60' : 'text-neutral-500'
                }`}>Email Address</Text>
                <TextInput 
                  className={`p-3 rounded-xl font-medium border ${
                    isDark ? 'bg-black/40 border-white/10 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                  }`} 
                  value={user?.email || ''} 
                  editable={false} 
                />
              </View>
            </View>
          </View>

          <View className={`border rounded-3xl p-5 shadow-lg ${
            isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
          }`}>
            <View className="flex-row items-center mb-4">
              <Lock size={20} color="#10B981" />
              <Text className={`font-black ml-2 text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                Security & Password
              </Text>
            </View>
            <View className="gap-y-4">
              <View>
                <Text className={`text-xs font-bold uppercase tracking-widest mb-1 ${
                  isDark ? 'text-white/60' : 'text-neutral-500'
                }`}>Current Password</Text>
                <TextInput 
                  className={`p-3 rounded-xl border ${
                    isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`} 
                  secureTextEntry 
                  value={passwordState.currentPassword} 
                  onChangeText={(t) => setPasswordState(p => ({...p, currentPassword: t}))} 
                />
              </View>
              <View>
                <Text className={`text-xs font-bold uppercase tracking-widest mb-1 ${
                  isDark ? 'text-white/60' : 'text-neutral-500'
                }`}>New Password</Text>
                <TextInput 
                  className={`p-3 rounded-xl border ${
                    isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`} 
                  secureTextEntry 
                  value={passwordState.newPassword} 
                  onChangeText={(t) => setPasswordState(p => ({...p, newPassword: t}))} 
                />
              </View>
              <TouchableOpacity 
                onPress={handleChangePassword}
                disabled={loading}
                className="bg-emerald-600 py-3 rounded-2xl items-center justify-center shadow-md active:scale-95 mt-2"
              >
                <Text className="text-white font-black text-xs">Update Password</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {activeTab === 'agency' && (
        <View className={`border rounded-3xl p-5 shadow-lg ${
          isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
        }`}>
          <View className="flex-row items-center mb-4">
            <Building2 size={20} color="#10B981" />
            <Text className={`font-black ml-2 text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>
              Agency Profile
            </Text>
          </View>
          <View className="gap-y-4">
            <View>
              <Text className={`text-xs font-bold uppercase tracking-widest mb-1 ${
                isDark ? 'text-white/60' : 'text-neutral-500'
              }`}>Agency Name</Text>
              <TextInput 
                className={`p-3 rounded-xl border font-medium ${
                  isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                }`}
                value={agencySettings.name} 
                onChangeText={(t) => setAgencySettings(p => ({...p, name: t}))} 
              />
            </View>
            <View>
              <Text className={`text-xs font-bold uppercase tracking-widest mb-1 ${
                isDark ? 'text-white/60' : 'text-neutral-500'
              }`}>Contact Email</Text>
              <TextInput 
                className={`p-3 rounded-xl border font-medium ${
                  isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                }`}
                value={agencySettings.email} 
                onChangeText={(t) => setAgencySettings(p => ({...p, email: t}))} 
              />
            </View>
            <TouchableOpacity 
              onPress={handleUpdateAgency}
              disabled={loading}
              className="bg-emerald-600 py-3 rounded-2xl items-center justify-center shadow-md active:scale-95 mt-2"
            >
              <Text className="text-white font-black text-xs">Save Agency Details</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}
