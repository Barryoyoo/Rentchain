import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, Animated } from 'react-native';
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
  ChevronRight,
  Sparkles,
} from 'lucide-react-native';

export const AppHeader = ({ title = 'RentChain' }: { title?: string }) => {
  const { user, logout, isAdmin, isSuper } = useAuth();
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
      {/* ── Top Header Bar with Safe Area Insets ── */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 16) }}
        className={`pb-3 px-5 flex-row items-center justify-between border-b ${
          isDark ? 'bg-black border-white/10' : 'bg-white border-neutral-200'
        }`}
      >
        {/* Left: Menu Drawer Toggle */}
        <TouchableOpacity
          onPress={() => setDrawerOpen(true)}
          className={`w-10 h-10 rounded-xl items-center justify-center border ${
            isDark ? 'bg-white/10 border-white/10' : 'bg-neutral-100 border-neutral-200'
          }`}
          activeOpacity={0.7}
        >
          <Menu size={20} color={isDark ? "#fff" : "#121614"} />
        </TouchableOpacity>

        {/* Center: Page Title */}
        <Text className={`font-black text-base tracking-tight ${
          isDark ? 'text-white' : 'text-neutral-900'
        }`}>{title}</Text>

        {/* Right: Theme Toggle + Avatar */}
        <View className="flex-row items-center gap-x-2">
          <ThemeToggle />
          <TouchableOpacity
            onPress={() => setAccountOpen(true)}
            className="w-10 h-10 rounded-full bg-emerald-600/20 border border-emerald-500/50 items-center justify-center"
            activeOpacity={0.7}
          >
            <Text className="text-emerald-500 font-black text-sm">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Account Dropdown Modal ── */}
      <Modal visible={accountOpen} transparent animationType="fade">
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' }}
          activeOpacity={1}
          onPress={() => setAccountOpen(false)}
        >
          {/* Card pinned top-right */}
          <View
            style={{ 
              position: 'absolute', 
              top: Math.max(insets.top + 60, 72), 
              right: 16, 
              width: 280 
            }}
            className={`border rounded-3xl p-5 shadow-2xl ${
              isDark ? 'bg-neutral-900 border-white/20' : 'bg-white border-neutral-200'
            }`}
          >
            {/* User profile */}
            <View className={`flex-row items-center gap-x-3 border-b pb-4 mb-4 ${
              isDark ? 'border-white/10' : 'border-neutral-200'
            }`}>
              <View className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/50 items-center justify-center">
                <Text className="text-emerald-500 font-black text-lg">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </Text>
              </View>
              <View className="flex-1">
                <Text className={`font-black text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`} numberOfLines={1}>
                  {user?.name || 'User'}
                </Text>
                <Text className={`text-xs ${isDark ? 'text-white/50' : 'text-neutral-500'}`} numberOfLines={1}>
                  {user?.email || ''}
                </Text>
                <View className="mt-1 self-start bg-emerald-500/20 px-2 py-0.5 rounded-full">
                  <Text className="text-emerald-500 font-bold text-[10px] uppercase">
                    {user?.role || 'Guest'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Quick Links */}
            <TouchableOpacity
              onPress={() => {
                setAccountOpen(false);
                router.push('/(dashboard)/settings' as any);
              }}
              className={`flex-row items-center justify-between py-2.5 px-3 rounded-xl mb-1 ${
                isDark ? 'active:bg-white/10' : 'active:bg-neutral-100'
              }`}
            >
              <View className="flex-row items-center gap-x-2.5">
                <Settings size={16} color="#10B981" />
                <Text className={`font-bold text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  Account Settings
                </Text>
              </View>
              <ChevronRight size={14} color={isDark ? "#ffffff40" : "#94a3b8"} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setAccountOpen(false);
                router.replace('/');
              }}
              className={`flex-row items-center justify-between py-2.5 px-3 rounded-xl mb-2 ${
                isDark ? 'active:bg-white/10' : 'active:bg-neutral-100'
              }`}
            >
              <View className="flex-row items-center gap-x-2.5">
                <Building2 size={16} color="#10B981" />
                <Text className={`font-bold text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  Public Listings
                </Text>
              </View>
              <ChevronRight size={14} color={isDark ? "#ffffff40" : "#94a3b8"} />
            </TouchableOpacity>

            {/* Logout Button */}
            <TouchableOpacity
              onPress={handleLogout}
              className="flex-row items-center justify-center gap-x-2 bg-red-500/15 border border-red-500/30 rounded-2xl py-3 mt-1 active:scale-95"
            >
              <LogOut size={16} color="#ef4444" />
              <Text className="text-red-500 font-black text-xs">Sign Out</Text>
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
            className={`w-72 h-full border-r shadow-2xl px-5 ${
              isDark ? 'bg-neutral-950 border-white/10' : 'bg-white border-neutral-200'
            }`}
          >
            {/* Drawer Header */}
            <View className={`flex-row items-center justify-between pb-5 border-b mb-4 ${
              isDark ? 'border-white/10' : 'border-neutral-200'
            }`}>
              <View className="flex-row items-center gap-x-2">
                <View className="w-8 h-8 rounded-lg bg-emerald-600 items-center justify-center shadow-md">
                  <Sparkles size={16} color="#fff" />
                </View>
                <Text className={`font-black text-lg ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  Rent<Text className="text-emerald-500">Chain</Text>
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setDrawerOpen(false)}
                className={`w-8 h-8 rounded-full items-center justify-center ${
                  isDark ? 'bg-white/10' : 'bg-neutral-100'
                }`}
              >
                <X size={16} color={isDark ? "#fff" : "#121614"} />
              </TouchableOpacity>
            </View>

            {/* Menu List */}
            <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
              <Text className={`text-[10px] font-black uppercase tracking-widest mb-3 ${
                isDark ? 'text-white/40' : 'text-neutral-400'
              }`}>Portal Menu</Text>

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
                      className={`flex-row items-center justify-between py-3 px-3.5 rounded-2xl ${
                        isDark ? 'active:bg-white/10' : 'active:bg-neutral-100'
                      }`}
                    >
                      <View className="flex-row items-center gap-x-3">
                        <View className="w-8 h-8 rounded-xl bg-emerald-500/10 items-center justify-center">
                          <Icon size={16} color="#10B981" />
                        </View>
                        <Text className={`font-bold text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                          {item.name}
                        </Text>
                      </View>
                      <ChevronRight size={14} color={isDark ? "#ffffff30" : "#94a3b8"} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {/* Drawer Footer */}
            <View className={`pt-4 border-t ${isDark ? 'border-white/10' : 'border-neutral-200'}`}>
              <TouchableOpacity
                onPress={handleLogout}
                className="flex-row items-center gap-x-3 py-3 px-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 active:scale-95"
              >
                <LogOut size={16} color="#ef4444" />
                <Text className="text-red-500 font-bold text-xs">Logout</Text>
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
