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
import { ArrowLeft, KeyRound, CheckCircle2 } from 'lucide-react-native';
import { router } from 'expo-router';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const handleResetRequest = async () => {
    if (!email.trim()) {
      Alert.alert('Notice', 'Please enter your registered email address.');
      return;
    }
    
    setLoading(true);
    try {
      await authAPI.forgotPassword(email.trim());
      setSubmitted(true);
    } catch (err: any) {
      Alert.alert('Notice', err.response?.data?.detail || 'Failed to send reset link.');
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

      {/* Top Header Bar */}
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
                Recover Password
              </Text>
              <Text className={`text-center mt-1 text-xs ${
                isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
              }`}>
                We will send recovery instructions to your email
              </Text>
            </View>

            {submitted ? (
              <View className="gap-y-4">
                <View className="items-center gap-2">
                  <CheckCircle2 size={36} color="#10B981" />
                  <Text className={`font-semibold text-sm text-center ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                    Check your inbox
                  </Text>
                  <Text className={`text-center text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                    A secure reset token has been dispatched to {email}.
                  </Text>
                </View>

                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/reset-password' as any)}
                  className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3.5 items-center justify-center mt-2 shadow-sm"
                >
                  <Text className="text-[#F0F5F2] font-bold text-sm">Enter Reset Token</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/login' as any)} 
                  className="py-1 items-center justify-center mt-1"
                >
                  <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Return to Sign In</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View className="gap-y-4">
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

                <TouchableOpacity 
                  onPress={handleResetRequest}
                  disabled={loading}
                  className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3.5 items-center justify-center mt-1 shadow-sm"
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="text-[#F0F5F2] font-bold text-sm">Send Recovery Link</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/reset-password' as any)}
                  className="py-1 items-center justify-center mt-1"
                >
                  <Text className={`text-xs font-semibold ${isDark ? 'text-[#34D399]' : 'text-[#059669]'}`}>
                    Already have a reset token? Enter it here
                  </Text>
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
