import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ImageBackground,
  Image,
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  Alert,
  ActivityIndicator
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../contexts/ThemeContext';
import { authAPI } from '../../services/api';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { ArrowLeft, Lock, CheckCircle2, Eye, EyeOff } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams();
  const initialToken = (params?.token as string) || '';

  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const handleResetPassword = async () => {
    if (!token.trim()) {
      Alert.alert('Notice', 'Please provide your password reset token.');
      return;
    }
    if (!newPassword || !confirmPassword) {
      Alert.alert('Notice', 'Please fill in both password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Notice', 'Passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Notice', 'Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      await authAPI.resetPassword(token.trim(), newPassword);
      setSuccess(true);
    } catch (err: any) {
      Alert.alert('Reset Failed', err.response?.data?.detail || 'Invalid or expired reset token.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground 
      source={require('../../../assets/images/bg-login.jpg')}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <StatusBar style="light" />
      <View className="absolute inset-0 bg-black/55" />

      {/* Header Bar */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 20) }}
        className="flex-row items-center justify-between px-6 pb-3 z-20"
      >
        <TouchableOpacity 
          onPress={() => router.push('/(auth)/login' as any)} 
          className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/40 border border-white/20 backdrop-blur-md"
        >
          <ArrowLeft size={14} color="#FFFFFF" />
          <Text className="font-semibold text-xs text-white">
            Sign In
          </Text>
        </TouchableOpacity>
        <ThemeToggle />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-center px-5 z-20"
      >
        <ScrollView 
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          <View className={`border rounded-3xl p-6 w-full max-w-md mx-auto shadow-2xl ${
            isDark 
              ? 'bg-[#141A17]/95 border-[#2A3530]' 
              : 'bg-white/95 border-white/40'
          }`}>
            <View className="items-center mb-5">
              <Image 
                source={require('../../../assets/images/logo-banner.png')} 
                style={{ width: 175, height: 48 }} 
                resizeMode="contain" 
                className="mb-2"
              />
              <Text className={`font-bold text-2xl tracking-tight text-center ${
                isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
              }`}>
                Create New Password
              </Text>
              <Text className={`text-center mt-1 text-xs ${
                isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
              }`}>
                Enter the recovery token received in your email and choose a strong password.
              </Text>
            </View>

            {success ? (
              <View className="gap-y-4 items-center">
                <View className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 items-center justify-center">
                  <CheckCircle2 size={32} color="#10B981" />
                </View>
                <Text className={`font-semibold text-sm text-center ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                  Password Successfully Reset
                </Text>
                <Text className={`text-center text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                  Your account has been secured with your new password. You can now sign in.
                </Text>
                <TouchableOpacity 
                  onPress={() => router.replace('/(auth)/login' as any)} 
                  className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3.5 items-center justify-center mt-2 shadow-sm"
                >
                  <Text className="text-[#F0F5F2] font-bold text-sm">Proceed to Sign In</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View className="gap-y-4">
                <View className="gap-y-1.5">
                  <Text className={`font-medium text-xs ml-0.5 ${
                    isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                  }`}>Reset Token</Text>
                  <TextInput
                    className={`w-full border rounded-xl px-4 py-3 text-sm font-mono ${
                      isDark 
                        ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                    }`}
                    placeholder="Enter security token from email"
                    placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                    value={token}
                    onChangeText={setToken}
                    autoCapitalize="none"
                  />
                </View>

                <View className="gap-y-1.5">
                  <Text className={`font-medium text-xs ml-0.5 ${
                    isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                  }`}>New Password</Text>
                  <View className="relative justify-center">
                    <TextInput
                      className={`w-full border rounded-xl pl-4 pr-11 py-3 text-sm ${
                        isDark 
                          ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                      }`}
                      placeholder="Minimum 8 characters"
                      placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                      value={newPassword}
                      onChangeText={setNewPassword}
                      secureTextEntry={!showPassword}
                    />
                    <TouchableOpacity 
                      onPress={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 p-1"
                      activeOpacity={0.7}
                    >
                      {showPassword ? (
                        <EyeOff size={18} color={isDark ? "#94A39B" : "#64748B"} />
                      ) : (
                        <Eye size={18} color={isDark ? "#94A39B" : "#64748B"} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                <View className="gap-y-1.5">
                  <Text className={`font-medium text-xs ml-0.5 ${
                    isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                  }`}>Confirm New Password</Text>
                  <View className="relative justify-center">
                    <TextInput
                      className={`w-full border rounded-xl pl-4 pr-11 py-3 text-sm ${
                        isDark 
                          ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                      }`}
                      placeholder="Re-enter password"
                      placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      secureTextEntry={!showConfirmPassword}
                    />
                    <TouchableOpacity 
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 p-1"
                      activeOpacity={0.7}
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={18} color={isDark ? "#94A39B" : "#64748B"} />
                      ) : (
                        <Eye size={18} color={isDark ? "#94A39B" : "#64748B"} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity 
                  onPress={handleResetPassword}
                  disabled={loading}
                  className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3.5 items-center justify-center mt-1 shadow-sm"
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="text-[#F0F5F2] font-bold text-sm">
                      Reset Password
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/login' as any)}
                  className="py-1 items-center justify-center"
                >
                  <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Cancel</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
