import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert, 
  RefreshControl, 
  Linking 
} from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { bookingsAPI } from '../../../services/api';
import { GuestGuidebookModal } from '../../../components/ui/GuestGuidebookModal';
import { BnbTurnoverModal } from '../../../components/ui/BnbTurnoverModal';
import { 
  Calendar, 
  User, 
  Phone, 
  Mail, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Building2, 
  Key, 
  Sparkles, 
  ShieldCheck, 
  ChevronRight,
  Filter
} from 'lucide-react-native';
import { WhatsappLogo } from 'phosphor-react-native';

export default function BookingsScreen() {
  const { isDark } = useAppTheme();
  const { isAdmin, isAgent } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');

  // Modal states
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [showGuidebook, setShowGuidebook] = useState(false);
  const [showTurnover, setShowTurnover] = useState(false);

  const fetchBookings = async () => {
    try {
      const res = await bookingsAPI.getAll();
      setBookings(res.data || []);
    } catch (err: any) {
      console.error('Failed to load bookings', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleConfirm = (id: string, guestName: string) => {
    Alert.alert(
      'Confirm Booking',
      `Confirm reservation for ${guestName}? This will lock the dates and notify the guest.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'default',
          onPress: async () => {
            try {
              await bookingsAPI.confirm(id);
              Alert.alert('Success', 'Booking confirmed successfully!');
              fetchBookings();
            } catch (err: any) {
              Alert.alert('Error', err.response?.data?.detail || 'Failed to confirm booking');
            }
          }
        }
      ]
    );
  };

  const handleCancel = (id: string, guestName: string) => {
    Alert.alert(
      'Cancel Booking',
      `Are you sure you want to cancel the reservation for ${guestName}?`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Cancel Reservation',
          style: 'destructive',
          onPress: async () => {
            try {
              await bookingsAPI.cancel(id);
              Alert.alert('Notice', 'Booking has been cancelled.');
              fetchBookings();
            } catch (err: any) {
              Alert.alert('Error', err.response?.data?.detail || 'Failed to cancel booking');
            }
          }
        }
      ]
    );
  };

  const formatCurrency = (amount: number) => {
    return `KES ${Number(amount || 0).toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-KE', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric' 
    });
  };

  const calculateNights = (checkIn: string, checkOut: string) => {
    if (!checkIn || !checkOut) return 1;
    const diff = new Date(checkOut).getTime() - new Date(checkIn).getTime();
    const nights = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return nights > 0 ? nights : 1;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return {
          bg: isDark ? 'bg-emerald-500/15 border-emerald-500/30' : 'bg-emerald-50 border-emerald-200',
          text: 'text-emerald-500',
          label: 'Confirmed',
          icon: CheckCircle2
        };
      case 'pending_agreement':
      case 'pending':
        return {
          bg: isDark ? 'bg-amber-500/15 border-amber-500/30' : 'bg-amber-50 border-amber-200',
          text: 'text-amber-500',
          label: 'Pending Review',
          icon: Clock
        };
      case 'cancelled':
        return {
          bg: isDark ? 'bg-red-500/15 border-red-500/30' : 'bg-red-50 border-red-200',
          text: 'text-red-500',
          label: 'Cancelled',
          icon: XCircle
        };
      default:
        return {
          bg: isDark ? 'bg-neutral-800 border-neutral-700' : 'bg-neutral-100 border-neutral-200',
          text: isDark ? 'text-neutral-400' : 'text-neutral-600',
          label: status,
          icon: Clock
        };
    }
  };

  const bList = Array.isArray(bookings) ? bookings : [];
  const confirmedCount = bList.filter((b) => b?.status === 'confirmed').length;
  const pendingCount = bList.filter((b) => b?.status === 'pending_agreement' || b?.status === 'pending').length;
  const filteredBookings = bList.filter((b) => {
    if (filterStatus === 'all') return true;
    return b?.status === filterStatus;
  });

  return (
    <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
      {/* Modals */}
      {selectedBooking && (
        <>
          <GuestGuidebookModal
            visible={showGuidebook}
            onClose={() => setShowGuidebook(false)}
            propertyTitle={selectedBooking.property_title || 'BnB Suite'}
            doorPin={selectedBooking.door_pin || '4829'}
          />
          <BnbTurnoverModal
            visible={showTurnover}
            onClose={() => setShowTurnover(false)}
            propertyTitle={selectedBooking.property_title || 'BnB Suite'}
            onComplete={() => fetchBookings()}
          />
        </>
      )}

      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchBookings();
            }}
            tintColor="#1E3A2F"
          />
        }
      >
        {/* Title */}
        <View className="mb-5">
          <Text className={`text-xl font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
            Stay & BnB Operations
          </Text>
          <Text className={`text-xs mt-0.5 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
            Manage guest arrivals, confirmations & turnovers
          </Text>
        </View>

        {/* KPI Summary */}
        <View className="flex-row gap-2.5 mb-5">
          <View className={`flex-1 border rounded-2xl p-3.5 ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <Text className={`text-[10px] font-semibold uppercase tracking-wider ${
              isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
            }`}>Total Bookings</Text>
            <Text className={`text-xl font-bold mt-1 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
              {bookings.length}
            </Text>
          </View>

          <View className={`flex-1 border rounded-2xl p-3.5 ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <Text className="text-[10px] font-semibold uppercase tracking-wider text-emerald-500">
              Confirmed
            </Text>
            <Text className="text-xl font-bold text-emerald-500 mt-1">
              {confirmedCount}
            </Text>
          </View>

          <View className={`flex-1 border rounded-2xl p-3.5 ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <Text className="text-[10px] font-semibold uppercase tracking-wider text-amber-500">
              Pending
            </Text>
            <Text className="text-xl font-bold text-amber-500 mt-1">
              {pendingCount}
            </Text>
          </View>
        </View>

        {/* Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2 mb-4">
          {[
            { id: 'all', label: 'All' },
            { id: 'pending_agreement', label: 'Pending' },
            { id: 'confirmed', label: 'Confirmed' },
            { id: 'cancelled', label: 'Cancelled' },
          ].map((tab) => {
            const active = filterStatus === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setFilterStatus(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl border ${
                  active
                    ? 'bg-[#1E3A2F] border-[#2D5A47]'
                    : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                }`}
              >
                <Text className={`text-xs font-semibold ${
                  active ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Bookings List */}
        {loading ? (
          <View className="py-12 items-center justify-center">
            <ActivityIndicator size="large" color="#1E3A2F" />
          </View>
        ) : filteredBookings.length === 0 ? (
          <View className={`rounded-2xl p-8 items-center justify-center border mt-2 ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <Calendar size={36} color={isDark ? "#8C9B93" : "#637069"} />
            <Text className={`text-sm font-semibold mt-3 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
              No reservations found
            </Text>
            <Text className={`text-xs mt-1 text-center ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
              Guest short-stay bookings made via the portal will appear here.
            </Text>
          </View>
        ) : (
          <View className="gap-y-3.5">
            {filteredBookings.map((b) => {
              const nights = calculateNights(b.check_in_date, b.check_out_date);
              const badge = getStatusBadge(b.status);
              const BadgeIcon = badge.icon;
              const guestPhone = b.guest_phone || b.phone;

              return (
                <View
                  key={b.booking_id || b._id}
                  className={`border rounded-2xl p-4 shadow-sm ${
                    isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                  }`}
                >
                  {/* Top Bar: Property & Status */}
                  <View className="flex-row items-start justify-between mb-3 border-b pb-3 border-[#222E27]/40">
                    <View className="flex-1 mr-2">
                      <View className="flex-row items-center gap-1.5 mb-0.5">
                        <Building2 size={13} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                        <Text className={`text-xs font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`} numberOfLines={1}>
                          {b.property_title || 'BnB Listing'}
                        </Text>
                      </View>
                      <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                        Unit {b.room_number || '1'} • {nights} {nights === 1 ? 'Night Stay' : 'Nights Stay'}
                      </Text>
                    </View>

                    <View className={`px-2.5 py-1 rounded-lg border flex-row items-center gap-1 ${badge.bg}`}>
                      <BadgeIcon size={11} className={badge.text} />
                      <Text className={`text-[10px] font-bold ${badge.text}`}>
                        {badge.label}
                      </Text>
                    </View>
                  </View>

                  {/* Guest Information */}
                  <View className="flex-row items-center justify-between mb-3">
                    <View className="flex-row items-center gap-2">
                      <View className={`w-8 h-8 rounded-xl items-center justify-center ${
                        isDark ? 'bg-[#1E3A2F]/30' : 'bg-[#1E3A2F]/10'
                      }`}>
                        <User size={15} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                      </View>
                      <View>
                        <Text className={`text-xs font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                          {b.guest_name || 'Guest'}
                        </Text>
                        <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                          {guestPhone || 'No phone provided'}
                        </Text>
                      </View>
                    </View>

                    {guestPhone && (
                      <View className="flex-row items-center gap-1.5">
                        <TouchableOpacity
                          onPress={() => {
                            const cleanPhone = guestPhone.replace(/[^0-9]/g, '');
                            Linking.openURL(`https://wa.me/${cleanPhone}`);
                          }}
                          className={`p-2 rounded-xl border ${
                            isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                          }`}
                        >
                          <WhatsappLogo size={14} color="#22c55e" />
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => Linking.openURL(`tel:${guestPhone}`)}
                          className={`p-2 rounded-xl border ${
                            isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                          }`}
                        >
                          <Phone size={14} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>

                  {/* Dates & Pricing Banner */}
                  <View className={`rounded-xl p-3 flex-row items-center justify-between mb-3 border ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
                  }`}>
                    <View>
                      <Text className={`text-[9px] font-semibold uppercase tracking-wider ${
                        isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                      }`}>Dates</Text>
                      <Text className={`text-xs font-bold mt-0.5 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                        {formatDate(b.check_in_date)} - {formatDate(b.check_out_date)}
                      </Text>
                      <Text className={`text-[10px] mt-0.5 ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                        {nights} Night{nights > 1 ? 's' : ''} Stay
                      </Text>
                    </View>

                    <View className="items-end">
                      <Text className={`text-[9px] font-semibold uppercase tracking-wider ${
                        isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                      }`}>Total Payout</Text>
                      <Text className={`text-base font-bold mt-0.5 ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                        {formatCurrency(b.total_price || b.total_amount || 0)}
                      </Text>
                    </View>
                  </View>

                  {/* Quick Operation Buttons */}
                  <View className="flex-row items-center gap-2 pt-1 border-t border-[#222E27]/40">
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedBooking(b);
                        setShowGuidebook(true);
                      }}
                      className={`flex-1 py-2 px-2.5 rounded-xl flex-row items-center justify-center border ${
                        isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
                      }`}
                    >
                      <Key size={12} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                      <Text className={`text-[11px] font-semibold ml-1.5 ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>
                        Guidebook
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        setSelectedBooking(b);
                        setShowTurnover(true);
                      }}
                      className={`flex-1 py-2 px-2.5 rounded-xl flex-row items-center justify-center border ${
                        isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
                      }`}
                    >
                      <Sparkles size={12} color="#eab308" />
                      <Text className={`text-[11px] font-semibold ml-1.5 ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>
                        Turnover
                      </Text>
                    </TouchableOpacity>

                    {(b.status === 'pending_agreement' || b.status === 'pending') && (
                      <>
                        <TouchableOpacity
                          onPress={() => handleConfirm(b.booking_id, b.guest_name)}
                          className="py-2 px-3 rounded-xl bg-[#1E3A2F] border border-[#2D5A47] flex-row items-center justify-center"
                        >
                          <CheckCircle2 size={12} color="#F0F5F2" />
                          <Text className="text-[11px] font-bold text-[#F0F5F2] ml-1">Confirm</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => handleCancel(b.booking_id, b.guest_name)}
                          className="py-2 px-2.5 rounded-xl bg-red-500/10 border border-red-500/20 items-center justify-center"
                        >
                          <XCircle size={13} color="#ef4444" />
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
