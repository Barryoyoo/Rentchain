import React, { useState } from 'react';
import { 
   View, 
   Text, 
   TextInput, 
   TouchableOpacity, 
   ImageBackground, 
   KeyboardAvoidingView, 
   Platform,
   SafeAreaView,
   Alert
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { authAPI } from '../../services/api';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { router } from 'expo-router';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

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
              <Text className="text-white/80 font-bold text-xl mt-4">Recover Password</Text>
              <Text className="text-white/60 text-center mt-2">
                We will send a password recovery link to your email.
              </Text>
            </View>

            {submitted ? (
              <View className="space-y-4 gap-y-4">
                <Text className="text-brand-cream font-bold text-center">Check your inbox</Text>
                <Text className="text-brand-cream/70 text-center text-sm">
                  We've sent a secure reset link to {email}. Follow the instructions to change your password.
                </Text>
                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/login' as any)} 
                  className="w-full bg-[#1E3A2F] rounded-xl py-4 items-center justify-center mt-4 border border-[#2D5B45]/20"
                >
                  <Text className="text-white font-bold text-lg">Back to Login</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View className="space-y-4 gap-y-4">
                <View className="space-y-2 gap-y-1">
                  <Text className="text-white/90 font-medium ml-1">Email address</Text>
                  <TextInput
                    className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder:text-white/30 focus:border-[#1E3A2F]"
                    placeholder="you@example.com"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <TouchableOpacity 
                  onPress={handleResetRequest}
                  disabled={loading}
                  className="w-full bg-[#1E3A2F] rounded-xl py-4 items-center justify-center mt-2 border border-[#2D5B45]/20"
                >
                  <Text className="text-white font-bold text-lg">
                    {loading ? 'Sending link...' : 'Send reset link'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/login' as any)}
                  className="py-2 items-center justify-center"
                >
                  <Text className="text-white/60 font-semibold text-sm">Cancel</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}
