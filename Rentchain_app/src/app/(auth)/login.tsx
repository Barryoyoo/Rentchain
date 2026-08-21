import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ImageBackground, 
  KeyboardAvoidingView, 
  Platform,
  SafeAreaView
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../../contexts/AuthContext';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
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
      alert('Login failed: ' + (err.message || 'Unknown error'));
    }
  };

  const handle2FASubmit = async () => {
    try {
      await loginWith2FA(email, password, otpCode, selectedProfileId);
      router.replace('/(dashboard)');
    } catch (err: any) {
      alert('2FA failed: ' + (err.message || 'Unknown error'));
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
      alert('Login failed: ' + (err.message || 'Unknown error'));
    }
  };

  if (requires2FA) {
    return (
      <ImageBackground source={{ uri: 'https://images.unsplash.com/photo-1669127300649-940337f1487e?w=1920' }} className="flex-1">
        <StatusBar style="light" />
        <View className="absolute inset-0 bg-black/60" />
        <SafeAreaView className="flex-1">
          <View className="flex-row justify-end px-6 pt-4"><ThemeToggle /></View>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 justify-center px-6">
            <View className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 w-full max-w-md mx-auto">
              <View className="items-center mb-8">
                <Text className="text-white font-bold text-2xl mt-4">Two-Factor Auth</Text>
                <Text className="text-white/60 text-center mt-2">Enter the 6-digit code</Text>
              </View>
              <View className="space-y-4 gap-y-4">
                <View className="space-y-2 gap-y-1">
                  <Text className="text-white/90 font-medium ml-1">Code</Text>
                  <TextInput
                    className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder:text-white/30 focus:border-[#1E3A2F]"
                    placeholder="123456"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={otpCode}
                    onChangeText={setOtpCode}
                    keyboardType="number-pad"
                  />
                </View>
                <TouchableOpacity onPress={handle2FASubmit} className="w-full bg-[#1E3A2F] rounded-xl py-4 items-center justify-center mt-2">
                  <Text className="text-white font-bold text-lg">Verify & Login</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setRequires2FA(false)} className="w-full border border-white/20 rounded-xl py-4 items-center justify-center mt-2">
                  <Text className="text-white font-bold text-lg">Back</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </ImageBackground>
    );
  }

  if (requiresSelection) {
    return (
      <ImageBackground source={{ uri: 'https://images.unsplash.com/photo-1669127300649-940337f1487e?w=1920' }} className="flex-1">
        <StatusBar style="light" />
        <View className="absolute inset-0 bg-black/60" />
        <SafeAreaView className="flex-1">
          <View className="flex-row justify-end px-6 pt-4"><ThemeToggle /></View>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 justify-center px-6">
            <View className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 w-full max-w-md mx-auto">
              <View className="items-center mb-8">
                <Text className="text-white font-bold text-2xl mt-4">Select Profile</Text>
                <Text className="text-white/60 text-center mt-2">Which one would you like to access?</Text>
              </View>
              <View className="space-y-4 gap-y-3">
                {profiles.map(profile => (
                  <TouchableOpacity
                    key={profile.profile_id}
                    onPress={() => handleProfileSelect(profile.profile_id)}
                    className="flex-col items-start p-4 border border-white/10 rounded-xl bg-black/30 hover:bg-[#1E3A2F]/10"
                  >
                    <Text className="font-bold text-white text-base">{profile.name}</Text>
                    <Text className="text-xs text-white/60 capitalize">{profile.role} • {profile.type}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity onPress={() => setRequiresSelection(false)} className="w-full border border-white/20 rounded-xl py-4 items-center justify-center mt-4">
                  <Text className="text-white font-bold text-lg">Back to Login</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </ImageBackground>
    );
  }

  return (
    <ImageBackground 
      source={{ uri: 'https://images.unsplash.com/photo-1669127300649-940337f1487e?w=1920' }} 
      className="flex-1"
    >
      <StatusBar style="light" />
      <View className="absolute inset-0 bg-black/60" />

      <SafeAreaView className="flex-1">
        <View className="flex-row justify-end px-6 pt-4">
          <ThemeToggle />
        </View>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-center px-6"
        >
          <View className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 w-full max-w-md mx-auto">
            <View className="items-center mb-8">
              <BrandLogo />
              <Text className="text-white/60 text-center mt-4">Kenya's trusted real estate management platform</Text>
            </View>

            <View className="space-y-4 gap-y-4">
              {/* Agency Name field removed */}

              <View className="space-y-2 gap-y-1">
                <Text className="text-white/90 font-medium ml-1">Email</Text>
                <TextInput
                  className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder:text-white/30 focus:border-[#1E3A2F]"
                  placeholder="your@email.com"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View className="space-y-2 gap-y-1">
                <Text className="text-white/90 font-medium ml-1">Password</Text>
                <TextInput
                  className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder:text-white/30 focus:border-[#1E3A2F]"
                  placeholder="Enter your password"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </View>

              <TouchableOpacity 
                onPress={handleLogin}
                className="w-full bg-[#1E3A2F] rounded-xl py-4 items-center justify-center mt-2 border border-[#2D5B45]/20"
              >
                <Text className="text-white font-bold text-lg">Sign In</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => router.push('/(auth)/forgot-password' as any)} 
                className="py-2 items-center justify-center mt-2"
              >
                <Text className="text-white/60 font-semibold text-sm">Forgot Password?</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => router.push('/(auth)/register' as any)} 
                className="py-2 items-center justify-center mt-1"
              >
                <Text className="text-white/80 text-sm">
                  Don't have an account? <Text className="text-[#C87A53] font-bold">Sign Up</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}
