import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ImageBackground,
  KeyboardAvoidingView, 
  Platform,
  ScrollView,
  Alert
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { ArrowLeft } from 'lucide-react-native';
import { router } from 'expo-router';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [requiresSelection, setRequiresSelection] = useState(false);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const { login, loginWith2FA } = useAuth();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const handleLogin = async () => {
    try {
      const result = await login(email, password);
      if (result.requires_selection) {
        setProfiles(result.profiles);
        setRequiresSelection(true);
      } else if (result.requires_2fa) {
        setRequires2FA(true);
        setSelectedProfileId(result.selected_profile);
      } else {
        router.replace('/(dashboard)');
      }
    } catch (err: any) {
      Alert.alert('Sign In Failed', err.message || 'Please check your credentials.');
    }
  };

  const handle2FASubmit = async () => {
    try {
      await loginWith2FA(email, password, otpCode, selectedProfileId);
      router.replace('/(dashboard)');
    } catch (err: any) {
      Alert.alert('2FA Verification Failed', err.message || 'Invalid code.');
    }
  };

  const handleProfileSelect = async (profile_id: string) => {
    try {
      const result = await login(email, password, profile_id);
      if (result.requires_2fa) {
        setRequiresSelection(false);
        setRequires2FA(true);
        setSelectedProfileId(result.selected_profile);
      } else {
        router.replace('/(dashboard)');
      }
    } catch (err: any) {
      Alert.alert('Sign In Failed', err.message || 'Error selecting profile.');
    }
  };

  return (
    <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Top Header with Safe Area Insets */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 16) }}
        className={`flex-row items-center justify-between px-6 pb-3 z-10 border-b ${
          isDark ? 'bg-[#0E1210] border-[#1C2520]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
        }`}
      >
        <TouchableOpacity 
          onPress={() => router.replace('/')} 
          className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
            isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
          }`}
        >
          <ArrowLeft size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
          <Text className={`font-semibold text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>
            Listings
          </Text>
        </TouchableOpacity>
        <ThemeToggle />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-center px-6"
      >
        <ScrollView 
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          <View className={`border rounded-2xl p-6 w-full max-w-md mx-auto shadow-sm ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <View className="items-center mb-6">
              <BrandLogo />
              <Text className={`text-center mt-2 text-xs ${
                isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
              }`}>Verified Real Estate Platform</Text>
            </View>

            {requires2FA ? (
              <View className="gap-y-4">
                <Text className={`font-bold text-base text-center ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                  Two-Factor Authentication
                </Text>
                <TextInput
                  className={`w-full border rounded-xl px-3.5 py-3 text-sm ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`}
                  placeholder="Enter 6-digit code"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  value={otpCode}
                  onChangeText={setOtpCode}
                  keyboardType="number-pad"
                />
                <TouchableOpacity 
                  onPress={handle2FASubmit}
                  className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3 items-center justify-center mt-1"
                >
                  <Text className="text-[#F0F5F2] font-bold text-sm">Verify & Sign In</Text>
                </TouchableOpacity>
              </View>
            ) : requiresSelection ? (
              <View className="gap-y-3">
                <Text className={`font-bold text-base text-center ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                  Select Profile
                </Text>
                {profiles.map(profile => (
                  <TouchableOpacity
                    key={profile.profile_id}
                    onPress={() => handleProfileSelect(profile.profile_id)}
                    className={`p-3.5 border rounded-xl ${
                      isDark ? 'border-[#222E27] bg-[#181F1C]' : 'border-[#E2E8E4] bg-[#F7F9F7]'
                    }`}
                  >
                    <Text className={`font-semibold text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>{profile.name}</Text>
                    <Text className={`text-xs capitalize mt-0.5 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>{profile.role} • {profile.type}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View className="gap-y-4">
                <View className="gap-y-1">
                  <Text className={`font-medium text-xs ml-0.5 ${
                    isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                  }`}>Email Address</Text>
                  <TextInput
                    className={`w-full border rounded-xl px-3.5 py-3 text-sm ${
                      isDark 
                        ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                        : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                    }`}
                    placeholder="name@domain.com"
                    placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View className="gap-y-1">
                  <Text className={`font-medium text-xs ml-0.5 ${
                    isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                  }`}>Password</Text>
                  <TextInput
                    className={`w-full border rounded-xl px-3.5 py-3 text-sm ${
                      isDark 
                        ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                        : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                    }`}
                    placeholder="Enter your password"
                    placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />
                </View>

                <TouchableOpacity 
                  onPress={handleLogin}
                  className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3.5 items-center justify-center mt-1"
                >
                  <Text className="text-[#F0F5F2] font-bold text-sm">Sign In</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/forgot-password' as any)} 
                  className="py-1 items-center justify-center"
                >
                  <Text className={`text-xs ${
                    isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                  }`}>Forgot Password?</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/register' as any)} 
                  className="py-1 items-center justify-center"
                >
                  <Text className={`text-xs ${
                    isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                  }`}>
                    Don't have an account? <Text className={`font-bold ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>Sign Up</Text>
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
