import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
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
      Alert.alert('Notice', 'Please enter your registered email address.');
      return;
    }
    
    setLoading(true);
    try {
      await authAPI.forgotPassword(email);
      setSubmitted(true);
    } catch (err: any) {
      Alert.alert('Notice', err.response?.data?.detail || 'Failed to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header Bar with Safe Area Insets */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 16) }}
        className={`flex-row items-center justify-between px-6 pb-3 z-10 border-b ${
          isDark ? 'bg-[#0E1210] border-[#1C2520]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
        }`}
      >
        <TouchableOpacity 
          onPress={() => router.push('/(auth)/login' as any)} 
          className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
            isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
          }`}
        >
          <ArrowLeft size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
          <Text className={`font-semibold text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>
            Sign In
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
              <Text className={`font-bold text-lg mt-2 ${
                isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
              }`}>Recover Password</Text>
              <Text className={`text-center mt-1 text-xs ${
                isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
              }`}>
                We will send password recovery instructions to your email.
              </Text>
            </View>

            {submitted ? (
              <View className="gap-y-4">
                <Text className={`font-semibold text-sm text-center ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                  Check your inbox
                </Text>
                <Text className={`text-center text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                  A secure reset link has been dispatched to {email}.
                </Text>
                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/login' as any)} 
                  className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3 items-center justify-center mt-2"
                >
                  <Text className="text-[#F0F5F2] font-bold text-sm">Return to Sign In</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View className="gap-y-4">
                <View className="gap-y-1">
                  <Text className={`font-medium text-xs ml-0.5 ${
                    isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                  }`}>Email Address</Text>
                  <TextInput
                    className={`w-full border rounded-xl px-3.5 py-2.5 text-sm ${
                      isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                    }`}
                    placeholder="name@domain.com"
                    placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <TouchableOpacity 
                  onPress={handleResetRequest}
                  disabled={loading}
                  className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3.5 items-center justify-center mt-1"
                >
                  <Text className="text-[#F0F5F2] font-bold text-sm">
                    {loading ? 'Sending...' : 'Send Recovery Link'}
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
    </View>
  );
}
