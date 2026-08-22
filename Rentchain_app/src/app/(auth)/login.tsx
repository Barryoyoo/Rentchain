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
      Alert.alert('Login Failed', err.message || 'Unknown error');
    }
  };

  const handle2FASubmit = async () => {
    try {
      await loginWith2FA(email, password, otpCode, selectedProfileId);
      router.replace('/(dashboard)');
    } catch (err: any) {
      Alert.alert('2FA Failed', err.message || 'Unknown error');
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
      Alert.alert('Login Failed', err.message || 'Unknown error');
    }
  };

  return (
    <ImageBackground 
      source={{ uri: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1920&auto=format&fit=crop&q=80' }} 
      className="flex-1"
      resizeMode="cover"
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      {/* Dynamic Glassmorphic Ambient Tint Overlay */}
      <View className={`absolute inset-0 ${isDark ? 'bg-black/75' : 'bg-white/85'}`} />

      {/* Top Header with Safe Area Insets */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 16) }}
        className="flex-row items-center justify-between px-6 pb-3 z-10"
      >
        <TouchableOpacity 
          onPress={() => router.replace('/')} 
          className={`flex-row items-center gap-1.5 px-3.5 py-2 rounded-full border shadow-sm ${
            isDark ? 'bg-black/60 border-white/20' : 'bg-white/90 border-neutral-300'
          }`}
        >
          <ArrowLeft size={16} color={isDark ? "#fff" : "#121614"} />
          <Text className={`font-bold text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Back to Listings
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
          <View className={`border rounded-3xl p-6 w-full max-w-md mx-auto shadow-2xl ${
            isDark ? 'bg-black/60 border-white/15' : 'bg-white/95 border-neutral-200 shadow-xl'
          }`}>
            <View className="items-center mb-6">
              <BrandLogo />
              <Text className={`text-center mt-3 text-xs ${
                isDark ? 'text-white/60' : 'text-neutral-600'
              }`}>Kenya's verified real estate platform</Text>
            </View>

            {requires2FA ? (
              <View className="space-y-4 gap-y-4">
                <Text className={`font-black text-xl text-center ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  Two-Factor Authentication
                </Text>
                <TextInput
                  className={`w-full border rounded-xl px-4 py-3.5 font-medium ${
                    isDark ? 'bg-black/40 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                  placeholder="Enter 6-digit code"
                  placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "#94a3b8"}
                  value={otpCode}
                  onChangeText={setOtpCode}
                  keyboardType="number-pad"
                />
                <TouchableOpacity 
                  onPress={handle2FASubmit}
                  className="w-full bg-emerald-600 rounded-2xl py-4 items-center justify-center mt-2 shadow-md active:scale-95 border border-emerald-500/30"
                >
                  <Text className="text-white font-black text-base">Verify & Sign In</Text>
                </TouchableOpacity>
              </View>
            ) : requiresSelection ? (
              <View className="space-y-3 gap-y-3">
                <Text className={`font-black text-lg text-center ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  Select Your Profile
                </Text>
                {profiles.map(profile => (
                  <TouchableOpacity
                    key={profile.profile_id}
                    onPress={() => handleProfileSelect(profile.profile_id)}
                    className={`p-4 border rounded-2xl ${
                      isDark ? 'border-white/10 bg-white/5' : 'border-neutral-200 bg-neutral-50'
                    }`}
                  >
                    <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>{profile.name}</Text>
                    <Text className={`text-xs capitalize ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>{profile.role} • {profile.type}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View className="space-y-4 gap-y-4">
                <View className="space-y-2 gap-y-1">
                  <Text className={`font-bold text-xs ml-1 ${
                    isDark ? 'text-white/80' : 'text-neutral-700'
                  }`}>Email Address</Text>
                  <TextInput
                    className={`w-full border rounded-xl px-4 py-3.5 font-medium ${
                      isDark 
                        ? 'bg-black/40 border-white/20 text-white' 
                        : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                    }`}
                    placeholder="your@email.com"
                    placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "#94a3b8"}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View className="space-y-2 gap-y-1">
                  <Text className={`font-bold text-xs ml-1 ${
                    isDark ? 'text-white/80' : 'text-neutral-700'
                  }`}>Password</Text>
                  <TextInput
                    className={`w-full border rounded-xl px-4 py-3.5 font-medium ${
                      isDark 
                        ? 'bg-black/40 border-white/20 text-white' 
                        : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                    }`}
                    placeholder="Enter your password"
                    placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "#94a3b8"}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />
                </View>

                <TouchableOpacity 
                  onPress={handleLogin}
                  className="w-full bg-emerald-600 rounded-2xl py-4 items-center justify-center mt-2 shadow-md active:scale-95 border border-emerald-500/30"
                >
                  <Text className="text-white font-black text-base">Sign In</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/forgot-password' as any)} 
                  className="py-1.5 items-center justify-center"
                >
                  <Text className={`font-semibold text-xs ${
                    isDark ? 'text-white/60' : 'text-neutral-500'
                  }`}>Forgot Password?</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/register' as any)} 
                  className="py-1.5 items-center justify-center"
                >
                  <Text className={`text-xs ${
                    isDark ? 'text-white/80' : 'text-neutral-700'
                  }`}>
                    Don't have an account? <Text className="text-emerald-500 font-bold">Sign Up</Text>
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
