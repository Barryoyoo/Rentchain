import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  RefreshControl,
  Alert 
} from 'react-native';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { notificationsAPI } from '../../../services/api';
import { 
  Bell, 
  CheckCheck, 
  CreditCard, 
  Wrench, 
  ShieldCheck, 
  Calendar, 
  Info, 
  CheckCircle2,
  Clock
} from 'lucide-react-native';

export default function NotificationsScreen() {
  const { isDark } = useAppTheme();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterUnreadOnly, setFilterUnreadOnly] = useState(false);

  const fetchNotifications = async () => {
    try {
      const res = await notificationsAPI.getAll();
      const raw = res?.data;
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw?.notifications) ? raw.notifications : []));
      setNotifications(list);
    } catch (err: any) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications((prev) =>
        (Array.isArray(prev) ? prev : []).map((n) => (n.notification_id === id ? { ...n, status: 'read' } : n))
      );
    } catch (err) {
      console.error('Failed to mark notification as read', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    const nList = Array.isArray(notifications) ? notifications : [];
    const unread = nList.filter((n) => n.status !== 'read');
    if (unread.length === 0) return;

    try {
      await Promise.all(unread.map((n) => notificationsAPI.markAsRead(n.notification_id)));
      setNotifications((prev) => (Array.isArray(prev) ? prev : []).map((n) => ({ ...n, status: 'read' })));
    } catch (err) {
      Alert.alert('Notice', 'Could not mark all notifications as read');
    }
  };

  const getNotificationIcon = (type: string) => {
    const cleanType = String(type || '').toLowerCase();
    if (cleanType.includes('pay') || cleanType.includes('rent') || cleanType.includes('mpesa')) {
      return { icon: CreditCard, color: '#10B981', bg: isDark ? 'bg-emerald-500/15' : 'bg-emerald-50' };
    }
    if (cleanType.includes('maintenance') || cleanType.includes('repair') || cleanType.includes('service')) {
      return { icon: Wrench, color: '#f59e0b', bg: isDark ? 'bg-amber-500/15' : 'bg-amber-50' };
    }
    if (cleanType.includes('verification') || cleanType.includes('deed') || cleanType.includes('shield')) {
      return { icon: ShieldCheck, color: '#3b82f6', bg: isDark ? 'bg-blue-500/15' : 'bg-blue-50' };
    }
    if (cleanType.includes('booking') || cleanType.includes('stay') || cleanType.includes('bnb')) {
      return { icon: Calendar, color: '#a855f7', bg: isDark ? 'bg-purple-500/15' : 'bg-purple-50' };
    }
    return { icon: Bell, color: '#1E3A2F', bg: isDark ? 'bg-[#1E3A2F]/20' : 'bg-[#1E3A2F]/10' };
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString('en-KE', { month: 'short', day: 'numeric' });
  };

  const filtered = filterUnreadOnly
    ? notifications.filter((n) => n.status !== 'read')
    : notifications;

  const unreadCount = notifications.filter((n) => n.status !== 'read').length;

  return (
    <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchNotifications();
            }}
            tintColor="#1E3A2F"
          />
        }
      >
        {/* Header & Controls */}
        <View className="mb-5 flex-row justify-between items-start">
          <View>
            <View className="flex-row items-center gap-2">
              <Text className={`text-xl font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                Notifications
              </Text>
              {unreadCount > 0 && (
                <View className="bg-emerald-500 px-2 py-0.5 rounded-full">
                  <Text className="text-[10px] font-bold text-white">{unreadCount} New</Text>
                </View>
              )}
            </View>
            <Text className={`text-xs mt-0.5 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
              System updates, payments & resident notices
            </Text>
          </View>

          {unreadCount > 0 && (
            <TouchableOpacity
              onPress={handleMarkAllAsRead}
              className="flex-row items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#2D5A47] bg-[#1E3A2F]/30"
            >
              <CheckCheck size={13} color="#A3C9B6" />
              <Text className="text-[11px] font-semibold text-[#A3C9B6]">Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Toggle */}
        <View className="flex-row gap-2 mb-4">
          <TouchableOpacity
            onPress={() => setFilterUnreadOnly(false)}
            className={`px-3.5 py-1.5 rounded-xl border ${
              !filterUnreadOnly
                ? 'bg-[#1E3A2F] border-[#2D5A47]'
                : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
            }`}
          >
            <Text className={`text-xs font-semibold ${
              !filterUnreadOnly ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
            }`}>
              All ({notifications.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setFilterUnreadOnly(true)}
            className={`px-3.5 py-1.5 rounded-xl border ${
              filterUnreadOnly
                ? 'bg-[#1E3A2F] border-[#2D5A47]'
                : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
            }`}
          >
            <Text className={`text-xs font-semibold ${
              filterUnreadOnly ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
            }`}>
              Unread ({unreadCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* List of Notifications */}
        {loading ? (
          <View className="py-12 items-center justify-center">
            <ActivityIndicator size="large" color="#1E3A2F" />
          </View>
        ) : filtered.length === 0 ? (
          <View className={`rounded-2xl p-8 items-center justify-center border mt-2 ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <Bell size={36} color={isDark ? "#8C9B93" : "#637069"} />
            <Text className={`text-sm font-semibold mt-3 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
              {filterUnreadOnly ? 'No unread notifications' : 'No notifications yet'}
            </Text>
            <Text className={`text-xs mt-1 text-center ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
              When payments are received, service requests update, or bookings arrive, you will be notified here.
            </Text>
          </View>
        ) : (
          <View className="gap-y-2.5">
            {filtered.map((item) => {
              const isUnread = item.status !== 'read';
              const iconMeta = getNotificationIcon(item.type || item.action);
              const IconComponent = iconMeta.icon;

              return (
                <TouchableOpacity
                  key={item.notification_id || item._id}
                  activeOpacity={0.7}
                  onPress={() => isUnread && handleMarkAsRead(item.notification_id)}
                  className={`border rounded-2xl p-4 flex-row items-start gap-3 ${
                    isDark 
                      ? isUnread ? 'bg-[#16201B] border-[#2A3F33]' : 'bg-[#141A17] border-[#222E27]'
                      : isUnread ? 'bg-[#F2F8F4] border-[#C8DFD2]' : 'bg-white border-[#E2E8E4]'
                  }`}
                >
                  {/* Icon */}
                  <View className={`w-9 h-9 rounded-xl items-center justify-center ${iconMeta.bg}`}>
                    <IconComponent size={16} color={iconMeta.color} />
                  </View>

                  {/* Content */}
                  <View className="flex-1">
                    <View className="flex-row items-center justify-between mb-0.5">
                      <Text className={`text-xs font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                        {item.title || 'Notification'}
                      </Text>
                      <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                        {formatDate(item.created_at)}
                      </Text>
                    </View>

                    <Text className={`text-xs leading-relaxed ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                      {item.message || item.content || ''}
                    </Text>
                  </View>

                  {/* Unread indicator dot */}
                  {isUnread && (
                    <View className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5" />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
