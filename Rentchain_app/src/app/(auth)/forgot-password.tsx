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
import { useAppTheme } from '../../contexts/ThemeContext';
import { authAPI } from '../../services/api';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { ArrowLeft } from 'lucide-react-native';
import { router } from 'expo-router';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const handleResetRequest = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }
    
    setLoading(true);
    try {
      await authAPI.forgotPassword(email);
      setSubmitted(true);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to request reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground 
      source={{ uri: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1920&auto=format&fit=crop&q=80' }} 
      className="flex-1"
      resizeMode="cover"
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      <View className={`absolute inset-0 ${isDark ? 'bg-black/75' : 'bg-white/85'}`} />

      {/* Header Bar with Safe Area Insets */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 16) }}
        className="flex-row items-center justify-between px-6 pb-3 z-10"
      >
        <TouchableOpacity 
          onPress={() => router.push('/(auth)/login' as any)} 
          className={`flex-row items-center gap-1.5 px-3.5 py-2 rounded-full border shadow-sm ${
            isDark ? 'bg-black/60 border-white/20' : 'bg-white/90 border-neutral-300'
          }`}
        >
          <ArrowLeft size={16} color={isDark ? "#fff" : "#121614"} />
          <Text className={`font-bold text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Back to Login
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
              <Text className={`font-black text-xl mt-3 ${
                isDark ? 'text-white' : 'text-neutral-900'
              }`}>Recover Password</Text>
              <Text className={`text-center mt-2 text-xs ${
                isDark ? 'text-white/60' : 'text-neutral-600'
              }`}>
                We will send a password recovery link to your email.
              </Text>
            </View>

            {submitted ? (
              <View className="space-y-4 gap-y-4">
                <Text className="text-emerald-500 font-bold text-center">Check your inbox</Text>
                <Text className={`text-center text-xs ${isDark ? 'text-white/70' : 'text-neutral-600'}`}>
                  We've sent a secure reset link to {email}. Follow the instructions to change your password.
                </Text>
                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/login' as any)} 
                  className="w-full bg-emerald-600 rounded-2xl py-4 items-center justify-center mt-2 shadow-md active:scale-95 border border-emerald-500/30"
                >
                  <Text className="text-white font-black text-base">Back to Login</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View className="space-y-4 gap-y-4">
                <View className="space-y-2 gap-y-1">
                  <Text className={`font-bold text-xs ml-1 ${
                    isDark ? 'text-white/80' : 'text-neutral-700'
                  }`}>Email Address</Text>
                  <TextInput
                    className={`w-full border rounded-xl px-4 py-3.5 font-medium ${
                      isDark ? 'bg-black/40 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                    }`}
                    placeholder="you@example.com"
                    placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "#94a3b8"}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <TouchableOpacity 
                  onPress={handleResetRequest}
                  disabled={loading}
                  className="w-full bg-emerald-600 rounded-2xl py-4 items-center justify-center mt-2 shadow-md active:scale-95 border border-emerald-500/30"
                >
                  <Text className="text-white font-black text-base">
                    {loading ? 'Sending Link...' : 'Send Reset Link'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/login' as any)}
                  className="py-2 items-center justify-center"
                >
                  <Text className={`font-bold text-xs ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>Cancel</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
