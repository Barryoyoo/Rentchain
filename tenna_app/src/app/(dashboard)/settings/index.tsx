import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Linking } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { authAPI, settingsAPI } from '../../../services/api';
import { SecurityService } from '../../../services/security';
import { 
  User, 
  Building2, 
  DollarSign, 
  Globe, 
  Lock, 
  Trash2, 
  ShieldAlert, 
  FileText, 
  ExternalLink, 
  ShieldCheck,
  Fingerprint,
  Smartphone,
  CheckCircle2,
  Eye,
  EyeOff
} from 'lucide-react-native';

export default function SettingsScreen() {
  const { user, isAdmin, isSuper, deleteAccount } = useAuth();
  const { isDark } = useAppTheme();
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState<'account' | 'agency' | 'billing' | 'system'>('account');

  // Device-Bound Biometric State
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [biometricsEnrolled, setBiometricsEnrolled] = useState(false);
  const [deviceId, setDeviceId] = useState('');
  const [biometricLoading, setBiometricLoading] = useState(false);
  
  // Account State
  const [passwordState, setPasswordState] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Agency/System State
  const [agencySettings, setAgencySettings] = useState({
    name: '', email: '', phone: '', address: '', mpesa_till: '', mpesa_paybill: ''
  });
  const [systemSettings, setSystemSettings] = useState({
    site_name: '', support_email: '', support_phone: '', platform_fee: '0'
  });

  useEffect(() => {
    checkDeviceBiometrics();
  }, []);

  const checkDeviceBiometrics = async () => {
    try {
      const available = await SecurityService.isBiometricAvailable();
      const info = await SecurityService.getEnrolledDeviceInfo();
      setBiometricsAvailable(available);
      setBiometricsEnrolled(info.enrolled);
      setDeviceId(info.deviceId);
    } catch (e) {
      // quiet fallback
    }
  };

  const handleToggleBiometrics = async () => {
    if (biometricsEnrolled) {
      Alert.alert(
        'Disable Biometric Unlock',
        'Remove biometric login for this device? You will need your password to sign in next time.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Disable',
            style: 'destructive',
            onPress: async () => {
              setBiometricLoading(true);
              await SecurityService.disableDeviceBiometrics();
              setBiometricsEnrolled(false);
              setBiometricLoading(false);
              Alert.alert('Notice', 'Biometric sign-in has been disabled on this device.');
            }
          }
        ]
      );
    } else {
      setBiometricLoading(true);
      try {
        const token = user?.token || await SecurityService.getSecureItem('tenna_token') || await SecurityService.getSecureItem('rentchain_token');
        if (!token) {
          Alert.alert('Notice', 'Session token unavailable. Please re-authenticate.');
          return;
        }
        const success = await SecurityService.enrollDeviceBiometrics(user, token);
        if (success) {
          setBiometricsEnrolled(true);
          Alert.alert('Success', 'Biometric unlock is now enabled on this device! Your session can only be unlocked from this physical device.');
        } else {
          Alert.alert('Notice', 'Biometric authorization was cancelled or failed.');
        }
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to setup biometrics');
      } finally {
        setBiometricLoading(false);
      }
    }
  };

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

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account Permanently',
      'Are you sure you want to permanently delete your Tenna account? All your personal profile information, active sessions, and tenancy records will be permanently removed. This action cannot be reversed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Permanently Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);
              await deleteAccount();
              Alert.alert('Account Deleted', 'Your account and personal data have been permanently removed.');
              router.replace('/(auth)/login');
            } catch (err: any) {
              Alert.alert('Error', err.response?.data?.detail || err.message || 'Failed to delete account. Please try again.');
            } finally {
              setDeleting(false);
            }
          }
        }
      ]
    );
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

          {/* Device-Specific Biometric Binding Card */}
          <View className={`border rounded-2xl p-4 shadow-sm ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center">
                <Fingerprint size={16} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                <Text className={`font-bold ml-2 text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                  Device Biometrics (Safaricom-Style)
                </Text>
              </View>
              {biometricsEnrolled ? (
                <View className="flex-row items-center bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <CheckCircle2 size={11} color="#10B981" />
                  <Text className="text-[10px] text-emerald-400 font-bold ml-1">Device Bound</Text>
                </View>
              ) : (
                <View className="bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                  <Text className="text-[10px] text-amber-400 font-semibold">Not Enrolled</Text>
                </View>
              )}
            </View>

            <Text className={`text-xs leading-relaxed mb-3 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
              When enabled, Face ID or Fingerprint unlocks your session on this specific physical phone only. Other phones or the web portal cannot access your session without independent password sign-in.
            </Text>

            <View className={`p-2.5 rounded-xl mb-3 flex-row items-center justify-between border ${
              isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
            }`}>
              <View className="flex-row items-center gap-2">
                <Smartphone size={14} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                <Text className={`text-[11px] font-medium ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                  {biometricsEnrolled ? 'Device Linked & Active' : 'This Physical Device'}
                </Text>
              </View>
              <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                Hardware Vault
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleToggleBiometrics}
              disabled={biometricLoading}
              className={`p-3 rounded-xl flex-row items-center justify-center border active:scale-95 ${
                biometricsEnrolled
                  ? isDark ? 'bg-rose-950/20 border-rose-900/30' : 'bg-rose-50 border-rose-200'
                  : 'bg-[#1E3A2F] border-[#2D5A47]'
              }`}
            >
              <Fingerprint 
                size={14} 
                color={biometricsEnrolled ? '#f43f5e' : '#F0F5F2'} 
              />
              <Text className={`text-xs font-bold ml-1.5 ${
                biometricsEnrolled ? 'text-rose-500' : 'text-[#F0F5F2]'
              }`}>
                {biometricLoading
                  ? 'Verifying Hardware...'
                  : biometricsEnrolled
                  ? 'Remove Biometric Binding for This Device'
                  : 'Enable Face ID / Fingerprint on This Phone'}
              </Text>
            </TouchableOpacity>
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
                <View className="relative justify-center">
                  <TextInput 
                    className={`pl-2.5 pr-9 py-2.5 rounded-lg text-xs border ${
                      isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                    }`} 
                    secureTextEntry={!showCurrentPassword} 
                    value={passwordState.currentPassword} 
                    onChangeText={(t) => setPasswordState(p => ({...p, currentPassword: t}))} 
                  />
                  <TouchableOpacity 
                    onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-2.5 p-1"
                    activeOpacity={0.7}
                  >
                    {showCurrentPassword ? (
                      <EyeOff size={16} color={isDark ? "#94A39B" : "#64748B"} />
                    ) : (
                      <Eye size={16} color={isDark ? "#94A39B" : "#64748B"} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>
              <View>
                <Text className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>New Password</Text>
                <View className="relative justify-center">
                  <TextInput 
                    className={`pl-2.5 pr-9 py-2.5 rounded-lg text-xs border ${
                      isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                    }`} 
                    secureTextEntry={!showNewPassword} 
                    value={passwordState.newPassword} 
                    onChangeText={(t) => setPasswordState(p => ({...p, newPassword: t}))} 
                  />
                  <TouchableOpacity 
                    onPress={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-2.5 p-1"
                    activeOpacity={0.7}
                  >
                    {showNewPassword ? (
                      <EyeOff size={16} color={isDark ? "#94A39B" : "#64748B"} />
                    ) : (
                      <Eye size={16} color={isDark ? "#94A39B" : "#64748B"} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>
              <View>
                <Text className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>Confirm New Password</Text>
                <View className="relative justify-center">
                  <TextInput 
                    className={`pl-2.5 pr-9 py-2.5 rounded-lg text-xs border ${
                      isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                    }`} 
                    secureTextEntry={!showConfirmPassword} 
                    value={passwordState.confirmPassword} 
                    onChangeText={(t) => setPasswordState(p => ({...p, confirmPassword: t}))} 
                  />
                  <TouchableOpacity 
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2.5 p-1"
                    activeOpacity={0.7}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={16} color={isDark ? "#94A39B" : "#64748B"} />
                    ) : (
                      <Eye size={16} color={isDark ? "#94A39B" : "#64748B"} />
                    )}
                  </TouchableOpacity>
                </View>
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

          {/* Legal & Compliance (Apple Guidelines 5.1.1(i) and 3.1.2) */}
          <View className={`border rounded-2xl p-4 shadow-sm ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <View className="flex-row items-center mb-3">
              <ShieldCheck size={16} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
              <Text className={`font-bold ml-2 text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                Legal & Privacy
              </Text>
            </View>
            <View className="gap-y-2">
              <TouchableOpacity
                onPress={() => Linking.openURL('https://tenna.co.ke/terms')}
                className={`flex-row items-center justify-between p-3 rounded-xl border ${
                  isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                }`}
              >
                <View className="flex-row items-center gap-2">
                  <FileText size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
                  <Text className={`text-xs font-semibold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                    Terms of Service (EULA)
                  </Text>
                </View>
                <ExternalLink size={12} color={isDark ? "#8C9B93" : "#637069"} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => Linking.openURL('https://tenna.co.ke/privacy')}
                className={`flex-row items-center justify-between p-3 rounded-xl border ${
                  isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                }`}
              >
                <View className="flex-row items-center gap-2">
                  <ShieldAlert size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
                  <Text className={`text-xs font-semibold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                    Privacy Policy
                  </Text>
                </View>
                <ExternalLink size={12} color={isDark ? "#8C9B93" : "#637069"} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Account Deletion (Apple Guideline 5.1.1(v) Compliance) */}
          <View className={`border rounded-2xl p-4 shadow-sm ${
            isDark ? 'bg-red-950/20 border-red-900/40' : 'bg-red-50/70 border-red-200'
          }`}>
            <View className="flex-row items-center mb-2">
              <Trash2 size={16} color="#ef4444" />
              <Text className="font-bold ml-2 text-sm text-red-500">
                Delete Account
              </Text>
            </View>
            <Text className={`text-xs mb-4 leading-4 ${
              isDark ? 'text-red-300/80' : 'text-red-700/80'
            }`}>
              Permanently delete your Tenna account and all associated personal data. This complies with Apple App Store Guideline 5.1.1(v). This action is irreversible.
            </Text>
            <TouchableOpacity 
              onPress={handleDeleteAccount}
              disabled={deleting}
              className="bg-red-600 border border-red-700 py-3 rounded-xl items-center justify-center flex-row gap-2"
            >
              <Trash2 size={14} color="#ffffff" />
              <Text className="text-white font-bold text-xs">
                {deleting ? 'Deleting Account...' : 'Delete Account Permanently'}
              </Text>
            </TouchableOpacity>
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
