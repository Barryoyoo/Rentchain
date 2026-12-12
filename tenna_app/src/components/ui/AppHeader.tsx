import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { notificationsAPI } from '../../services/api';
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
  Wrench,
  Receipt,
  FileText,
  UserCheck,
  Building,
  Coins,
  Bell,
  CalendarCheck
} from 'lucide-react-native';

export const AppHeader = ({ title = 'Tenna' }: { title?: string }) => {
  const { user, logout, isAdmin, isSuper, isAgent, isTenant } = useAuth();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    if (!user) {
      setUnreadCount(0);
      return;
    }
    const fetchUnread = async () => {
      try {
        const res = await notificationsAPI.getAll();
        if (isMounted && res?.data) {
          const list = Array.isArray(res.data) ? res.data : (Array.isArray((res.data as any).data) ? (res.data as any).data : []);
          const unread = list.filter((n: any) => n.status !== 'read').length;
          setUnreadCount(unread);
        }
      } catch (e) {
        // quiet error
      }
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 60000);
    return () => { isMounted = false; clearInterval(interval); };
  }, [user]);

  const handleLogout = async () => {
    setAccountOpen(false);
    setDrawerOpen(false);
    await logout();
    router.replace('/(auth)/login');
  };

  const navItems = isTenant ? [
    { name: 'Dashboard', route: '/(dashboard)', icon: LayoutDashboard },
    { name: 'Rent & Payments', route: '/(dashboard)/rent', icon: Receipt },
    { name: 'Service Requests', route: '/(dashboard)/maintenance', icon: Wrench },
    { name: 'Notifications', route: '/(dashboard)/notifications', icon: Bell },
    { name: 'Communities', route: '/(dashboard)/communities', icon: HandshakeIcon },
    { name: 'Settings', route: '/(dashboard)/settings', icon: Settings },
  ] : [
    { name: 'Dashboard', route: '/(dashboard)', icon: LayoutDashboard },
    { name: 'Properties', route: '/(dashboard)/properties', icon: Building2 },
    { name: 'Tenants', route: '/(dashboard)/tenants', icon: Users },
    { name: 'Stay & BnB Bookings', route: '/(dashboard)/bookings', icon: CalendarCheck },
    { name: 'Rent & Leases', route: '/(dashboard)/rent', icon: Receipt },
    { name: 'Transactions', route: '/(dashboard)/transactions', icon: CreditCard },
    { name: 'Maintenance', route: '/(dashboard)/maintenance', icon: Wrench },
    { name: 'Verifications', route: '/(dashboard)/verifications', icon: ShieldCheck },
    { name: 'Analytics', route: '/(dashboard)/analytics', icon: BarChart2 },
    { name: 'Notifications', route: '/(dashboard)/notifications', icon: Bell },
    { name: 'Communities', route: '/(dashboard)/communities', icon: HandshakeIcon },
    ...(isAdmin || isSuper ? [
      { name: 'User Management', route: '/(dashboard)/users', icon: UserCheck },
      { name: 'Audit Logs', route: '/(dashboard)/auditlogs', icon: FileText },
    ] : []),
    ...(isSuper ? [
      { name: 'Agency Registry', route: '/(dashboard)/superadmin-companies', icon: Building },
      { name: 'Billing Control', route: '/(dashboard)/superadmin-billing', icon: Coins },
    ] : []),
    { name: 'Settings', route: '/(dashboard)/settings', icon: Settings },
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

        {/* Right: Notifications + Theme Toggle + Avatar */}
        <View className="flex-row items-center gap-x-2">
          {/* Notifications Bell */}
          <TouchableOpacity
            onPress={() => router.push('/(dashboard)/notifications' as any)}
            className={`w-9 h-9 rounded-xl items-center justify-center border relative ${
              isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
            }`}
            activeOpacity={0.7}
          >
            <Bell size={16} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
            {unreadCount > 0 && (
              <View className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-emerald-500 items-center justify-center border border-[#0E1210]">
                <Text className="text-[8px] font-bold text-white leading-none">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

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
              <Image 
                source={require('../../../assets/images/logo-banner.png')} 
                style={{ width: 135, height: 36 }} 
                resizeMode="contain" 
              />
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
