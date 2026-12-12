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
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { ArrowLeft, Building2, Eye, EyeOff, ShieldCheck, Dot } from 'lucide-react-native';
import { SecurityService } from '../../services/security';
import { router } from 'expo-router';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [requiresSelection, setRequiresSelection] = useState(false);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const { login, loginWith2FA } = useAuth();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const handlePostLoginNavigation = async (user: any) => {
    if (user?.status === 'pending') {
      router.replace('/(auth)/pending-approval' as any);
      return;
    }

    try {
      const isAvailable = await SecurityService.isBiometricAvailable();
      const isEnrolled = await SecurityService.isDeviceBiometricsEnrolled();

      if (isAvailable && !isEnrolled && user?.token) {
        Alert.alert(
          'Enable Biometric Login',
          'Would you like to authorize Face ID / Fingerprint unlock on this device? Your biometric access will be securely bound to this specific phone only.',
          [
            {
              text: 'Not Now',
              style: 'cancel',
              onPress: () => router.replace('/(dashboard)'),
            },
            {
              text: 'Enable',
              onPress: async () => {
                await SecurityService.enrollDeviceBiometrics(user, user.token);
                router.replace('/(dashboard)');
              },
            },
          ]
        );
        return;
      }
    } catch {
      // Fallback directly to dashboard
    }

    router.replace('/(dashboard)');
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Notice', 'Please enter both your email address and password.');
      return;
    }
    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (result.requires_selection) {
        setProfiles(result.profiles);
        setRequiresSelection(true);
      } else if (result.requires_2fa) {
        setRequires2FA(true);
        setSelectedProfileId(result.selected_profile);
      } else {
        await handlePostLoginNavigation(result.user);
      }
    } catch (err: any) {
      Alert.alert('Sign In Failed', err.message || 'Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handle2FASubmit = async () => {
    if (!otpCode.trim()) return;
    setLoading(true);
    try {
      const result = await loginWith2FA(email.trim(), password, otpCode.trim(), selectedProfileId);
      await handlePostLoginNavigation(result.user);
    } catch (err: any) {
      Alert.alert('2FA Verification Failed', err.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSelect = async (profile_id: string) => {
    setLoading(true);
    try {
      const result = await login(email.trim(), password, profile_id);
      if (result.requires_2fa) {
        setRequiresSelection(false);
        setRequires2FA(true);
        setSelectedProfileId(result.selected_profile);
      } else {
        await handlePostLoginNavigation(result.user);
      }
    } catch (err: any) {
      Alert.alert('Sign In Failed', err.message || 'Error selecting profile.');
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
      {/* Dark Backdrop Overlay matching Web bg-black/50 */}
      <View className="absolute inset-0 bg-black/55" />

      {/* Top Header Bar */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 20) }}
        className="flex-row items-center justify-between px-6 pb-3 z-20"
      >
        <TouchableOpacity 
          onPress={() => router.replace('/')} 
          className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/40 border border-white/20 backdrop-blur-md"
        >
          <ArrowLeft size={14} color="#FFFFFF" />
          <Text className="font-semibold text-xs text-white">
            Listings
          </Text>
        </TouchableOpacity>
        <ThemeToggle />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-center px-5 z-20"
      >
        <ScrollView 
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: 30 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Glass Card Container Matching Web Design */}
          <View className={`border rounded-3xl p-6 w-full max-w-md mx-auto shadow-2xl ${
            isDark 
              ? 'bg-[#141A17]/95 border-[#2A3530]' 
              : 'bg-white/95 border-white/40'
          }`}>
            {/* Real Logo Header */}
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
                Welcome to Tenna
              </Text>
              <Text className={`text-center mt-1 text-xs ${
                isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
              }`}>
                Kenya's trusted real estate management platform
              </Text>
            </View>

            {requires2FA ? (
              <View className="gap-y-4">
                <View className="items-center gap-y-1 mb-2">
                  <ShieldCheck size={24} color="#10B981" />
                  <Text className={`font-bold text-base text-center ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                    Two-Factor Authentication
                  </Text>
                  <Text className={`text-xs text-center ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                    Enter the 6-digit code from your authenticator app
                  </Text>
                </View>

                <TextInput
                  className={`w-full border rounded-xl px-4 py-3.5 text-base text-center font-mono tracking-widest ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`}
                  placeholder="000000"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  value={otpCode}
                  onChangeText={setOtpCode}
                  keyboardType="number-pad"
                  maxLength={6}
                />
                <TouchableOpacity 
                  onPress={handle2FASubmit}
                  disabled={loading || otpCode.length !== 6}
                  className={`w-full rounded-xl py-3.5 items-center justify-center mt-1 ${
                    otpCode.length === 6 ? 'bg-[#1E3A2F] border border-[#2D5A47]' : 'bg-gray-400 opacity-60'
                  }`}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="text-[#F0F5F2] font-bold text-sm">Verify & Sign In</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => setRequires2FA(false)}
                  className="py-2 items-center justify-center"
                >
                  <Text className={`text-xs font-medium ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                    Back to Login
                  </Text>
                </TouchableOpacity>
              </View>
            ) : requiresSelection ? (
              <View className="gap-y-3">
                <Text className={`font-bold text-base text-center ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                  Select Profile
                </Text>
                <Text className={`text-xs text-center mb-2 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                  Your email is linked to multiple profiles. Select one to continue:
                </Text>
                {(Array.isArray(profiles) ? profiles : []).map(profile => (
                  <TouchableOpacity
                    key={profile.profile_id}
                    onPress={() => handleProfileSelect(profile.profile_id)}
                    className={`p-3.5 border rounded-xl flex-row items-center justify-between ${
                      isDark ? 'border-[#222E27] bg-[#181F1C]' : 'border-[#E2E8E4] bg-[#F7F9F7]'
                    }`}
                  >
                    <View>
                      <Text className={`font-semibold text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>{profile.name}</Text>
                      <Text className={`text-xs capitalize mt-0.5 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>{profile.role} • {profile.type}</Text>
                    </View>
                    <Dot size={20} color="#10B981" />
                  </TouchableOpacity>
                ))}

                <TouchableOpacity 
                  onPress={() => setRequiresSelection(false)}
                  className="py-2 items-center justify-center mt-2"
                >
                  <Text className={`text-xs font-medium ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                    Back to Login
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View className="gap-y-4">
                {/* Email Address */}
                <View className="gap-y-1.5">
                  <Text className={`font-medium text-xs ml-0.5 ${
                    isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                  }`}>Email Address</Text>
                  <TextInput
                    className={`w-full border rounded-xl px-4 py-3 text-sm ${
                      isDark 
                        ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                    }`}
                    placeholder="your@email.com"
                    placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                {/* Password with Eye Show/Hide Toggle */}
                <View className="gap-y-1.5">
                  <Text className={`font-medium text-xs ml-0.5 ${
                    isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                  }`}>Password</Text>
                  <View className="relative justify-center">
                    <TextInput
                      className={`w-full border rounded-xl pl-4 pr-11 py-3 text-sm ${
                        isDark 
                          ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                      }`}
                      placeholder="Enter your password"
                      placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                      value={password}
                      onChangeText={setPassword}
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
                  
                  {/* Forgot Password Right-Aligned Link (matching web) */}
                  <View className="flex-row justify-end mt-0.5">
                    <TouchableOpacity 
                      onPress={() => router.push('/(auth)/forgot-password' as any)} 
                    >
                      <Text className={`text-xs font-semibold ${
                        isDark ? 'text-[#34D399]' : 'text-[#059669]'
                      }`}>Forgot password?</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Sign In Primary Action Button */}
                <TouchableOpacity 
                  onPress={handleLogin}
                  disabled={loading}
                  className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3.5 items-center justify-center mt-1 shadow-sm"
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="text-[#F0F5F2] font-bold text-sm">Sign In</Text>
                  )}
                </TouchableOpacity>

                {/* Create Account Link (matching web) */}
                <View className="mt-2 items-center">
                  <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#64748B]'}`}>
                    Don't have an account?{' '}
                    <Text 
                      onPress={() => router.push('/(auth)/register' as any)} 
                      className={`font-bold ${isDark ? 'text-[#34D399]' : 'text-[#059669]'}`}
                    >
                      Create account
                    </Text>
                  </Text>
                </View>

                {/* Landlord / Agency Secondary CTA Button (matching web) */}
                <View className={`pt-3.5 mt-2 border-t ${isDark ? 'border-[#222E27]' : 'border-[#E2E8F0]'}`}>
                  <TouchableOpacity 
                    onPress={() => router.push('/(auth)/register' as any)}
                    className={`w-full py-2.5 px-3 rounded-xl border items-center justify-center ${
                      isDark 
                        ? 'bg-[#181F1C]/60 border-[#34D399]/30' 
                        : 'bg-[#F0FDF4] border-[#059669]/30'
                    }`}
                  >
                    <Text className={`text-xs font-semibold text-center ${
                      isDark ? 'text-[#34D399]' : 'text-[#059669]'
                    }`}>
                      Are you an Agency or Landlord? List your Property
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
