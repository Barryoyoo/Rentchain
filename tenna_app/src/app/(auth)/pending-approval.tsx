import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { Clock, ShieldCheck, LogOut, RefreshCw } from 'lucide-react-native';
import { router } from 'expo-router';

export default function PendingApprovalScreen() {
  const { user, logout, checkAuth, isPending } = useAuth();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!isPending && user) {
      router.replace('/(dashboard)');
      return;
    }

    const interval = setInterval(() => {
      checkAuth();
    }, 15000);

    return () => clearInterval(interval);
  }, [isPending, user]);

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header Bar */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 16) }}
        className={`flex-row items-center justify-between px-6 pb-3 z-10 border-b ${
          isDark ? 'bg-[#0E1210] border-[#1C2520]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
        }`}
      >
        <BrandLogo />
        <ThemeToggle />
      </View>

      <ScrollView 
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View className={`border rounded-3xl p-6 w-full max-w-md mx-auto shadow-sm ${
          isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
        }`}>
          {/* Status Icon */}
          <View className="items-center mb-5">
            <View className={`w-16 h-16 rounded-3xl items-center justify-center mb-3 ${
              isDark ? 'bg-amber-500/15 border border-amber-500/30' : 'bg-amber-50 border border-amber-200'
            }`}>
              <Clock size={32} color="#f59e0b" />
            </View>
            <Text className={`font-bold text-xl text-center ${
              isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
            }`}>
              Account Under Review
            </Text>
            <Text className={`text-center text-xs mt-1 ${
              isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
            }`}>
              Awaiting Administrator Approval
            </Text>
          </View>

          {/* Explanation */}
          <Text className={`text-center text-xs leading-relaxed mb-5 ${
            isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
          }`}>
            Hello <Text className="font-bold">{user?.name || 'Partner'}</Text>, your Tenna account was successfully created and is being reviewed by our trust & security team.
          </Text>

          {/* Notice Card */}
          <View className={`rounded-2xl p-4 flex-row items-start gap-3 mb-6 border ${
            isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
          }`}>
            <ShieldCheck size={18} color="#10B981" className="mt-0.5" />
            <View className="flex-1">
              <Text className={`text-xs font-bold mb-1 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                Why is review required?
              </Text>
              <Text className={`text-[11px] leading-relaxed ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                To guarantee zero fake listings and prevent real estate fraud in Kenya, all agency, caretaker, and landlord profiles are verified before granting portal access.
              </Text>
            </View>
          </View>

          {/* Checking Status Indicator */}
          <View className="flex-row items-center justify-center gap-2 mb-6">
            <ActivityIndicator size="small" color="#10B981" />
            <Text className={`text-[11px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
              Checking review status automatically...
            </Text>
          </View>

          {/* Buttons */}
          <TouchableOpacity
            onPress={() => checkAuth()}
            className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3.5 flex-row items-center justify-center gap-2 mb-2.5 shadow-sm"
          >
            <RefreshCw size={14} color="#F0F5F2" />
            <Text className="text-[#F0F5F2] font-bold text-xs">Refresh Status Now</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleLogout}
            className="w-full py-2.5 flex-row items-center justify-center gap-1.5"
          >
            <LogOut size={13} color="#ef4444" />
            <Text className="text-red-500 font-semibold text-xs">Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
