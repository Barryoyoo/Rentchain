import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { ThemeToggle } from './ThemeToggle';
import {
  Menu,
  X,
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  ShieldCheck,
  BarChart2,
  Handshake as HandshakeIcon,
  Settings,
  LogOut,
  ChevronRight
} from 'lucide-react-native';

export const AppHeader = ({ title = 'RentChain' }: { title?: string }) => {
  const { user, logout } = useAuth();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const handleLogout = async () => {
    setAccountOpen(false);
    setDrawerOpen(false);
    await logout();
    router.replace('/(auth)/login');
  };

  const navItems = [
    { name: 'Dashboard',     route: '/(dashboard)',              icon: LayoutDashboard },
    { name: 'Properties',    route: '/(dashboard)/properties',   icon: Building2 },
    { name: 'Tenants',       route: '/(dashboard)/tenants',      icon: Users },
    { name: 'Transactions',  route: '/(dashboard)/transactions', icon: CreditCard },
    { name: 'Verifications', route: '/(dashboard)/verifications',icon: ShieldCheck },
    { name: 'Analytics',     route: '/(dashboard)/analytics',    icon: BarChart2 },
    { name: 'Communities',   route: '/(dashboard)/communities',  icon: HandshakeIcon },
    { name: 'Settings',      route: '/(dashboard)/settings',     icon: Settings },
  ];

  return (
    <>
      {/* ── Top Header Bar ── */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 16) }}
        className={`pb-3 px-5 flex-row items-center justify-between border-b ${
          isDark ? 'bg-[#0E1210] border-[#1C2520]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
        }`}
      >
        {/* Left: Menu Drawer Toggle */}
        <TouchableOpacity
          onPress={() => setDrawerOpen(true)}
          className={`w-9 h-9 rounded-xl items-center justify-center border ${
            isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
          }`}
          activeOpacity={0.7}
        >
          <Menu size={18} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
        </TouchableOpacity>

        {/* Center: Page Title */}
        <Text className={`font-bold text-sm tracking-tight ${
          isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
        }`}>{title}</Text>

        {/* Right: Theme Toggle + Avatar */}
        <View className="flex-row items-center gap-x-2">
          <ThemeToggle />
          <TouchableOpacity
            onPress={() => setAccountOpen(true)}
            className={`w-9 h-9 rounded-xl border items-center justify-center ${
              isDark ? 'bg-[#1E3A2F]/40 border-[#2D5A47]' : 'bg-[#1E3A2F]/10 border-[#1E3A2F]/20'
            }`}
            activeOpacity={0.7}
          >
            <Text className={`font-bold text-xs ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Account Dropdown Modal ── */}
      <Modal visible={accountOpen} transparent animationType="fade">
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }}
          activeOpacity={1}
          onPress={() => setAccountOpen(false)}
        >
          <View
            style={{ 
              position: 'absolute', 
              top: Math.max(insets.top + 60, 72), 
              right: 16, 
              width: 270 
            }}
            className={`border rounded-2xl p-4 shadow-xl ${
              isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
            }`}
          >
            {/* User profile */}
            <View className={`flex-row items-center gap-x-3 border-b pb-3 mb-3 ${
              isDark ? 'border-[#222E27]' : 'border-[#EEF2EF]'
            }`}>
              <View className={`w-10 h-10 rounded-xl border items-center justify-center ${
                isDark ? 'bg-[#1E3A2F]/40 border-[#2D5A47]' : 'bg-[#1E3A2F]/10 border-[#1E3A2F]/20'
              }`}>
                <Text className={`font-bold text-base ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </Text>
              </View>
              <View className="flex-1">
                <Text className={`font-bold text-xs ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`} numberOfLines={1}>
                  {user?.name || 'User'}
                </Text>
                <Text className={`text-[11px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`} numberOfLines={1}>
                  {user?.email || ''}
                </Text>
              </View>
            </View>

            {/* Quick Links */}
            <TouchableOpacity
              onPress={() => {
                setAccountOpen(false);
                router.push('/(dashboard)/settings' as any);
              }}
              className={`flex-row items-center justify-between py-2 px-2.5 rounded-lg mb-1 ${
                isDark ? 'active:bg-[#1E2522]' : 'active:bg-[#F0F4F1]'
              }`}
            >
              <View className="flex-row items-center gap-x-2">
                <Settings size={15} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                <Text className={`text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#121614]'}`}>
                  Settings
                </Text>
              </View>
              <ChevronRight size={13} color={isDark ? "#5C6B63" : "#94A39B"} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setAccountOpen(false);
                router.replace('/');
              }}
              className={`flex-row items-center justify-between py-2 px-2.5 rounded-lg mb-2 ${
                isDark ? 'active:bg-[#1E2522]' : 'active:bg-[#F0F4F1]'
              }`}
            >
              <View className="flex-row items-center gap-x-2">
                <Building2 size={15} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                <Text className={`text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#121614]'}`}>
                  Public Portal
                </Text>
              </View>
              <ChevronRight size={13} color={isDark ? "#5C6B63" : "#94A39B"} />
            </TouchableOpacity>

            {/* Logout Button */}
            <TouchableOpacity
              onPress={handleLogout}
              className="flex-row items-center justify-center gap-x-1.5 bg-red-500/10 border border-red-500/20 rounded-xl py-2.5 mt-1"
            >
              <LogOut size={14} color="#ef4444" />
              <Text className="text-red-500 font-semibold text-xs">Sign Out</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ── Slide-in Navigation Drawer ── */}
      <Modal visible={drawerOpen} transparent animationType="slide">
        <View className="flex-1 flex-row">
          {/* Drawer Body */}
          <View 
            style={{ paddingTop: Math.max(insets.top + 8, 20), paddingBottom: Math.max(insets.bottom, 20) }}
            className={`w-72 h-full border-r px-5 ${
              isDark ? 'bg-[#0E1210] border-[#1C2520]' : 'bg-white border-[#E2E8E4]'
            }`}
          >
            {/* Drawer Header */}
            <View className={`flex-row items-center justify-between pb-4 border-b mb-3 ${
              isDark ? 'border-[#1C2520]' : 'border-[#E4E9E5]'
            }`}>
              <View className="flex-row items-center gap-x-2">
                <View className="w-8 h-8 rounded-lg bg-[#1E3A2F] items-center justify-center">
                  <Building2 size={16} color="#F0F5F2" />
                </View>
                <Text className={`font-bold text-base ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                  RentChain
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setDrawerOpen(false)}
                className={`w-7 h-7 rounded-lg items-center justify-center border ${
                  isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F0F4F1] border-[#D6DDD8]'
                }`}
              >
                <X size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
              </TouchableOpacity>
            </View>

            {/* Menu List */}
            <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
              <View className="gap-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <TouchableOpacity
                      key={item.route}
                      onPress={() => {
                        setDrawerOpen(false);
                        router.push(item.route as any);
                      }}
                      className={`flex-row items-center justify-between py-2.5 px-3 rounded-xl ${
                        isDark ? 'active:bg-[#141A17]' : 'active:bg-[#F0F4F1]'
                      }`}
                    >
                      <View className="flex-row items-center gap-x-2.5">
                        <View className={`w-7 h-7 rounded-lg items-center justify-center ${
                          isDark ? 'bg-[#181F1C]' : 'bg-[#F0F4F1]'
                        }`}>
                          <Icon size={14} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                        </View>
                        <Text className={`font-medium text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#121614]'}`}>
                          {item.name}
                        </Text>
                      </View>
                      <ChevronRight size={12} color={isDark ? "#5C6B63" : "#94A39B"} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {/* Drawer Footer */}
            <View className={`pt-3 border-t ${isDark ? 'border-[#1C2520]' : 'border-[#E4E9E5]'}`}>
              <TouchableOpacity
                onPress={handleLogout}
                className="flex-row items-center gap-x-2 py-2.5 px-3 rounded-xl bg-red-500/10 border border-red-500/20"
              >
                <LogOut size={14} color="#ef4444" />
                <Text className="text-red-500 font-semibold text-xs">Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Backdrop Tap to Close */}
          <TouchableOpacity
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }}
            activeOpacity={1}
            onPress={() => setDrawerOpen(false)}
          />
        </View>
      </Modal>
    </>
  );
};
