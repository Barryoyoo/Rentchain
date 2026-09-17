import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { authAPI, settingsAPI } from '../../../services/api';
import { User, Building2, DollarSign, Globe, Lock } from 'lucide-react-native';

export default function SettingsScreen() {
  const { user, isAdmin, isSuper } = useAuth();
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
      Alert.alert('Success', 'Agency profile updated');
    } catch (err: any) {
      Alert.alert('Notice', err.response?.data?.detail || 'Update failed');
    } finally { setLoading(false); }
  };

  const handleChangePassword = async () => {
    if (!passwordState.currentPassword || !passwordState.newPassword) {
      Alert.alert('Notice', 'Please fill in both current and new password');
      return;
    }
    if (passwordState.newPassword !== passwordState.confirmPassword) {
      Alert.alert('Notice', 'Passwords do not match');
      return;
    }
    try {
      setLoading(true);
      await authAPI.changePassword({ currentPassword: passwordState.currentPassword, newPassword: passwordState.newPassword });
      Alert.alert('Success', 'Password successfully updated');
      setPasswordState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) { 
      Alert.alert('Notice', err.response?.data?.detail || 'Password update failed'); 
    } finally { setLoading(false); }
  };

  return (
    <ScrollView 
      className={`flex-1 px-5 pt-5 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-5">
        <Text className={`text-xl font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
          Settings
        </Text>
        <Text className={`${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'} text-xs mt-0.5`}>
          Account security and agency configuration
        </Text>
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-5" contentContainerStyle={{ gap: 8 }}>
        <TouchableOpacity 
          onPress={() => setActiveTab('account')}
          className={`px-3.5 py-1.5 rounded-lg flex-row items-center border ${
            activeTab === 'account' 
              ? 'bg-[#1E3A2F] border-[#2D5A47]' 
              : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}
        >
          <User size={14} color={activeTab === 'account' ? '#F0F5F2' : isDark ? '#8C9B93' : '#637069'} />
          <Text className={`ml-1.5 font-medium text-xs ${activeTab === 'account' ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-[#4A5750]'}`}>
            Account
          </Text>
        </TouchableOpacity>

        {isAdmin && (
          <TouchableOpacity 
            onPress={() => setActiveTab('agency')}
            className={`px-3.5 py-1.5 rounded-lg flex-row items-center border ${
              activeTab === 'agency' 
                ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
            }`}
          >
            <Building2 size={14} color={activeTab === 'agency' ? '#F0F5F2' : isDark ? '#8C9B93' : '#637069'} />
            <Text className={`ml-1.5 font-medium text-xs ${activeTab === 'agency' ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-[#4A5750]'}`}>
              Agency
            </Text>
          </TouchableOpacity>
        )}

        {isSuper && (
          <TouchableOpacity 
            onPress={() => setActiveTab('system')}
            className={`px-3.5 py-1.5 rounded-lg flex-row items-center border ${
              activeTab === 'system' 
                ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
            }`}
          >
            <Globe size={14} color={activeTab === 'system' ? '#F0F5F2' : isDark ? '#8C9B93' : '#637069'} />
            <Text className={`ml-1.5 font-medium text-xs ${activeTab === 'system' ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-[#4A5750]'}`}>
              System
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Content */}
      {activeTab === 'account' && (
        <View className="gap-y-4">
          <View className={`border rounded-2xl p-4 shadow-sm ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <View className="flex-row items-center mb-3">
              <User size={16} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
              <Text className={`font-bold ml-2 text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                User Profile
              </Text>
            </View>
            <View className="gap-y-3">
              <View>
                <Text className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>Full Name</Text>
                <TextInput 
                  className={`p-2.5 rounded-lg text-xs border ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`} 
                  value={user?.name || ''} 
                  editable={false} 
                />
              </View>
              <View>
                <Text className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>Email Address</Text>
                <TextInput 
                  className={`p-2.5 rounded-lg text-xs border ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`} 
                  value={user?.email || ''} 
                  editable={false} 
                />
              </View>
            </View>
          </View>

          <View className={`border rounded-2xl p-4 shadow-sm ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <View className="flex-row items-center mb-3">
              <Lock size={16} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
              <Text className={`font-bold ml-2 text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                Change Password
              </Text>
            </View>
            <View className="gap-y-3">
              <View>
                <Text className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>Current Password</Text>
                <TextInput 
                  className={`p-2.5 rounded-lg text-xs border ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`} 
                  secureTextEntry 
                  value={passwordState.currentPassword} 
                  onChangeText={(t) => setPasswordState(p => ({...p, currentPassword: t}))} 
                />
              </View>
              <View>
                <Text className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>New Password</Text>
                <TextInput 
                  className={`p-2.5 rounded-lg text-xs border ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`} 
                  secureTextEntry 
                  value={passwordState.newPassword} 
                  onChangeText={(t) => setPasswordState(p => ({...p, newPassword: t}))} 
                />
              </View>
              <View>
                <Text className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>Confirm New Password</Text>
                <TextInput 
                  className={`p-2.5 rounded-lg text-xs border ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`} 
                  secureTextEntry 
                  value={passwordState.confirmPassword} 
                  onChangeText={(t) => setPasswordState(p => ({...p, confirmPassword: t}))} 
                />
              </View>
              <TouchableOpacity 
                onPress={handleChangePassword}
                disabled={loading}
                className="bg-[#1E3A2F] border border-[#2D5A47] py-3 rounded-xl items-center justify-center mt-1"
              >
                <Text className="text-[#F0F5F2] font-bold text-xs">Update Password</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {activeTab === 'agency' && (
        <View className={`border rounded-2xl p-4 shadow-sm ${
          isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
        }`}>
          <View className="flex-row items-center mb-3">
            <Building2 size={16} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
            <Text className={`font-bold ml-2 text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
              Agency Information
            </Text>
          </View>
          <View className="gap-y-3">
            <View>
              <Text className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${
                isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
              }`}>Agency Name</Text>
              <TextInput 
                className={`p-2.5 rounded-lg text-xs border ${
                  isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                }`}
                value={agencySettings.name} 
                onChangeText={(t) => setAgencySettings(p => ({...p, name: t}))} 
              />
            </View>
            <View>
              <Text className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${
                isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
              }`}>Contact Email</Text>
              <TextInput 
                className={`p-2.5 rounded-lg text-xs border ${
                  isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                }`}
                value={agencySettings.email} 
                onChangeText={(t) => setAgencySettings(p => ({...p, email: t}))} 
              />
            </View>
            <TouchableOpacity 
              onPress={handleUpdateAgency}
              disabled={loading}
              className="bg-[#1E3A2F] border border-[#2D5A47] py-3 rounded-xl items-center justify-center mt-1"
            >
              <Text className="text-[#F0F5F2] font-bold text-xs">Save Agency Details</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}
