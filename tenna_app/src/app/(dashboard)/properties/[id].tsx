import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Image, Dimensions, Alert, Linking, Share } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { useSaved } from '../../../contexts/SavedContext';
import { propertiesAPI, analyticsAPI, tenantsAPI, transactionsAPI } from '../../../services/api';
import { resolveImageUrl } from '../../../services/client';
import { Property360Viewer } from '../../../components/ui/Property360Viewer';
import { PropertyBookingModal } from '../../../components/ui/PropertyBookingModal';
import { ViewingGatePassModal } from '../../../components/ui/ViewingGatePassModal';
import { FloorplanMatrixModal } from '../../../components/ui/FloorplanMatrixModal';
import { SubmeterBillingModal } from '../../../components/ui/SubmeterBillingModal';
import { BnbAccessDispatchModal } from '../../../components/ui/BnbAccessDispatchModal';
import { LandRegistryShieldBadge, ScamPreventionBanner } from '../../../components/ui/LandRegistryShieldBadge';
import { SecurityService } from '../../../services/security';
import { 
  ArrowLeft, 
  MapPin, 
  BedDouble, 
  Bath, 
  Building2, 
  ShieldCheck, 
  Users, 
  Compass,
  Layers,
  Calendar,
  Heart,
  Navigation,
  Key,
  Calculator,
  QrCode
} from 'lucide-react-native';
import { WhatsappLogo } from 'phosphor-react-native';

const { width } = Dimensions.get('window');

export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams();
  const { isAdmin } = useAuth();
  const { isDark } = useAppTheme();
  const { isSaved, toggleSave } = useSaved();
  const insets = useSafeAreaInsets();
  
  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [show360, setShow360] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showGatePass, setShowGatePass] = useState(false);
  const [showFloorplan, setShowFloorplan] = useState(false);
  const [showSubmeter, setShowSubmeter] = useState(false);
  const [showBnbDispatch, setShowBnbDispatch] = useState(false);

  const propertyId = String(id);
  const saved = isSaved(propertyId);

  useEffect(() => {
    fetchPropertyDetails();
  }, [id]);

  const fetchPropertyDetails = async () => {
    try {
      setLoading(true);
      const [propRes, anaRes, tenRes, txnRes] = await Promise.all([
        propertiesAPI.getById(id).catch(() => ({ data: null })),
        analyticsAPI.getPropertyAnalytics(id).catch(() => ({ data: null })),
        tenantsAPI.getAll({ property_id: id }).catch(() => ({ data: [] })),
        transactionsAPI.getAll({ property_id: id }).catch(() => ({ data: [] }))
      ]);

      if (!propRes.data) {
        Alert.alert('Notice', 'Property details could not be found.');
        router.back();
        return;
      }

      setProperty(propRes.data);
      setAnalytics(anaRes.data);
      const rawT = tenRes?.data;
      setTenants(Array.isArray(rawT) ? rawT : (Array.isArray(rawT?.data) ? rawT.data : []));
      const rawTx = txnRes?.data;
      setTransactions(Array.isArray(rawTx) ? rawTx : (Array.isArray(rawTx?.data) ? rawTx.data : []));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `KES ${Number(amount || 0).toLocaleString()}`;
  };

  const handleOpenWhatsApp = () => {
    SecurityService.triggerHaptic('selection');
    const agentPhone = (property?.agent_phone || '+254791087502').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hello, I am inquiring about ${property?.title} (${formatCurrency(property?.price)}) on Tenna Kenya.`);
    Linking.openURL(`https://wa.me/${agentPhone}?text=${msg}`);
  };

  const handleOpenDirections = () => {
    SecurityService.triggerHaptic('selection');
    const query = encodeURIComponent(`${property?.title || ''} ${property?.location || 'Nairobi Kenya'}`);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
  };

  if (loading) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
        <ActivityIndicator size="large" color="#1E3A2F" />
      </View>
    );
  }

  if (!property) return null;

  return (
    <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
      <ScrollView 
        className="flex-1" 
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Image or 360 Tour View */}
        <View className={`relative ${show360 ? 'pt-12 px-4' : 'h-72'}`}>
          {show360 ? (
            <Property360Viewer 
              isDark={isDark} 
              propertyTitle={property.title} 
              videoUrl={property.video_url || property.video || property.tour_url} 
            />
          ) : (
            <View className={`w-full h-full relative ${isDark ? 'bg-[#181F1C]' : 'bg-[#E4E9E5]'}`}>
              {property.images?.[0] ? (
                <Image source={{ uri: resolveImageUrl(property.images[0]) }} className="w-full h-full" resizeMode="cover" />
              ) : (
                <View className="w-full h-full items-center justify-center">
                  <Building2 size={54} color={isDark ? "#5C6B63" : "#94A39B"} />
                </View>
              )}
              <View className="absolute inset-0 bg-black/40" />
            </View>
          )}

          {/* Back Button */}
          <View 
            style={{ top: Math.max(insets.top + 6, 20) }}
            className="absolute left-4 z-10 flex-row items-center gap-2"
          >
            <TouchableOpacity 
              className="w-9 h-9 bg-black/80 rounded-xl items-center justify-center border border-white/10"
              onPress={() => router.back()}
            >
              <ArrowLeft size={18} color="#F0F5F2" />
            </TouchableOpacity>
          </View>

          {/* Top Right Quick Actions (360 Toggle & Favorite Heart) */}
          <View 
            style={{ top: Math.max(insets.top + 6, 20) }}
            className="absolute right-4 z-10 flex-row items-center gap-2"
          >
            <TouchableOpacity
              onPress={() => toggleSave(propertyId)}
              className={`w-9 h-9 rounded-xl items-center justify-center border ${
                saved ? 'bg-rose-600 border-rose-500' : 'bg-black/80 border-white/10'
              }`}
            >
              <Heart size={16} color="#fff" fill={saved ? '#fff' : 'transparent'} />
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => setShow360(!show360)}
              className={`flex-row items-center px-3 py-1.5 rounded-xl border ${
                show360 
                  ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                  : 'bg-black/80 border-white/10'
              }`}
            >
              <Compass size={14} color={show360 ? "#F0F5F2" : "#A3C9B6"} />
              <Text className="text-white font-medium text-xs ml-1">
                {show360 ? 'Photos' : '360°'}
              </Text>
            </TouchableOpacity>
          </View>

          {!show360 && (
            <View className="absolute bottom-4 left-4 right-4">
              <Text className="text-xl font-bold text-white drop-shadow">{property.title}</Text>
              <View className="flex-row items-center mt-1">
                <MapPin size={13} color="#A3C9B6" />
                <Text className="text-white/90 text-xs ml-1 font-medium">{property.location}</Text>
              </View>
            </View>
          )}
        </View>

        <View className="px-4 py-4">
          {/* Scam Prevention & Verification Shield Banner */}
          <ScamPreventionBanner />

          {/* Ministry of Lands Verification Badge */}
          <LandRegistryShieldBadge lrNumber={property.title_deed_number || 'NAIROBI/BLOCK 118/420'} />

          {/* Quick Action Navigation & WhatsApp Pills */}
          <View className="flex-row gap-2.5 mb-4">
            <TouchableOpacity
              onPress={handleOpenWhatsApp}
              className="flex-1 py-3 px-3 rounded-2xl bg-emerald-600/15 border border-emerald-500/30 flex-row items-center justify-center gap-2 active:scale-95"
            >
              <WhatsappLogo size={16} weight="fill" color="#A3C9B6" />
              <Text className="text-emerald-300 font-bold text-xs">WhatsApp Host</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleOpenDirections}
              className={`flex-1 py-3 px-3 rounded-2xl border flex-row items-center justify-center gap-2 active:scale-95 ${
                isDark ? 'bg-[#141A17] border-[#2D5A47]' : 'bg-white border-[#D6DDD8]'
              }`}
            >
              <Navigation size={15} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
              <Text className={`font-bold text-xs ${isDark ? 'text-[#F0F5F2]' : 'text-[#1E3A2F]'}`}>Directions</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowGatePass(true)}
              className={`py-3 px-3 rounded-2xl border flex-row items-center justify-center gap-1.5 active:scale-95 ${
                isDark ? 'bg-[#141A17] border-[#2D5A47]' : 'bg-white border-[#D6DDD8]'
              }`}
            >
              <QrCode size={15} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
              <Text className={`font-bold text-xs ${isDark ? 'text-[#F0F5F2]' : 'text-[#1E3A2F]'}`}>Gate Pass</Text>
            </TouchableOpacity>
          </View>

          {/* Main Info Box */}
          <View className={`flex-row justify-between items-center p-4 rounded-2xl border mb-4 ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <View>
              <Text className={`text-[10px] uppercase font-semibold tracking-wider mb-0.5 ${
                isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
              }`}>
                {property.property_type === 'bnb' ? 'Nightly Rate' : 'Monthly Rent'}
              </Text>
              <Text className={`text-xl font-bold ${
                isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'
              }`}>{formatCurrency(property.price)}</Text>
            </View>
            <View className={`px-3 py-1 rounded-md border ${
              isDark ? 'bg-[#1E3A2F]/40 border-[#2D5A47]' : 'bg-[#1E3A2F]/10 border-[#1E3A2F]/20'
            }`}>
              <Text className={`text-xs font-semibold capitalize ${
                isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'
              }`}>
                {property.status || 'Available'}
              </Text>
            </View>
          </View>

          {/* Property Manager / Landlord Tools Hub */}
          {isAdmin && (
            <View className="mb-4 p-4 rounded-2xl bg-[#141A17] border border-[#2D5A47]">
              <Text className="text-white font-bold text-xs uppercase tracking-wider mb-2.5">
                Estate Management Tools
              </Text>
              <View className="flex-row flex-wrap gap-2">
                <TouchableOpacity
                  onPress={() => setShowFloorplan(true)}
                  className="px-3 py-2 rounded-xl bg-[#1E3A2F] border border-[#3E6554] flex-row items-center gap-1.5"
                >
                  <Layers size={13} color="#A3C9B6" />
                  <Text className="text-white text-xs font-bold">Floorplan Matrix</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setShowSubmeter(true)}
                  className="px-3 py-2 rounded-xl bg-[#1E3A2F] border border-[#3E6554] flex-row items-center gap-1.5"
                >
                  <Calculator size={13} color="#A3C9B6" />
                  <Text className="text-white text-xs font-bold">Submeter Billing</Text>
                </TouchableOpacity>

                {property.property_type === 'bnb' && (
                  <TouchableOpacity
                    onPress={() => setShowBnbDispatch(true)}
                    className="px-3 py-2 rounded-xl bg-[#1E3A2F] border border-[#3E6554] flex-row items-center gap-1.5"
                  >
                    <Key size={13} color="#A3C9B6" />
                    <Text className="text-white text-xs font-bold">BnB Keypad Dispatch</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* Units / Rooms Breakdown */}
          {Array.isArray(property?.rooms) && property.rooms.length > 0 && (
            <View className="mb-5">
              <View className="flex-row items-center justify-between mb-2.5">
                <Text className={`text-base font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                  Units & Rooms ({property.rooms.length})
                </Text>
                <View className={`px-2.5 py-0.5 rounded-md border ${
                  isDark ? 'bg-[#1E3A2F]/30 border-[#2D5A47]' : 'bg-[#1E3A2F]/10 border-[#1E3A2F]/20'
                }`}>
                  <Text className={`text-xs font-medium ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                    {(property.rooms || []).filter((r: any) => r?.status !== 'occupied').length} Vacant
                  </Text>
                </View>
              </View>

              <View className="gap-y-2">
                {(property.rooms || []).map((room: any, index: number) => (
                  <View
                    key={index}
                    className={`p-3.5 rounded-xl border flex-row items-center justify-between ${
                      isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                    }`}
                  >
                    <View className="flex-row items-center gap-3">
                      <View className={`w-8 h-8 rounded-lg items-center justify-center border ${
                        isDark ? 'bg-[#1E2522] border-[#2A3530]' : 'bg-[#F0F4F1] border-[#D6DDD8]'
                      }`}>
                        <Layers size={15} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                      </View>
                      <View>
                        <Text className={`font-semibold text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                          Unit {room.room_number}
                        </Text>
                        <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                          KES {Number(room.rent_amount).toLocaleString()} / mo
                        </Text>
                      </View>
                    </View>

                    <View className={`px-2.5 py-1 rounded-md border ${
                      room.status === 'occupied' 
                        ? 'bg-red-500/10 border-red-500/20' 
                        : isDark ? 'bg-[#1E3A2F]/30 border-[#2D5A47]' : 'bg-[#1E3A2F]/10 border-[#1E3A2F]/20'
                    }`}>
                      <Text className={`text-xs font-medium capitalize ${
                        room.status === 'occupied' ? 'text-red-400' : isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'
                      }`}>
                        {room.status || 'vacant'}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Specifications Grid */}
          <View className="flex-row flex-wrap justify-between gap-y-2.5 mb-5">
            {property.bedrooms && (
              <View className={`w-[48%] border p-3.5 rounded-xl items-center ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}>
                <BedDouble size={18} color={isDark ? "#8C9B93" : "#637069"} />
                <Text className={`font-bold text-sm mt-1.5 capitalize ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                  {property.bedrooms}
                </Text>
                <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Bedrooms</Text>
              </View>
            )}
            {property.bathrooms && (
              <View className={`w-[48%] border p-3.5 rounded-xl items-center ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}>
                <Bath size={18} color={isDark ? "#8C9B93" : "#637069"} />
                <Text className={`font-bold text-sm mt-1.5 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                  {property.bathrooms}
                </Text>
                <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Bathrooms</Text>
              </View>
            )}
          </View>

          {/* Title Deed Registry Verification */}
          {property.title_deed_number && (
            <View className={`p-3.5 rounded-xl border mb-5 flex-row items-center gap-2.5 ${
              isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-[#F0F4F1] border-[#D6DDD8]'
            }`}>
              <ShieldCheck size={20} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
              <View className="flex-1">
                <Text className={`font-semibold text-xs uppercase tracking-wider ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                  Land Registry Verified
                </Text>
                <Text className={`text-xs mt-0.5 ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                  Land Title: {property.title_deed_number}
                </Text>
              </View>
            </View>
          )}

          {/* Description */}
          <View className="mb-5">
            <Text className={`text-sm font-bold mb-1.5 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
              Description
            </Text>
            <Text className={`text-xs leading-relaxed ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
              {property.description || 'No description provided.'}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Booking / Viewing Action Bar */}
      <View 
        style={{ paddingBottom: Math.max(insets.bottom + 8, 16) }}
        className={`p-4 border-t flex-row items-center gap-3 ${
          isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
        }`}
      >
        <TouchableOpacity
          onPress={() => setShowBookingModal(true)}
          className="flex-1 py-3.5 rounded-xl items-center justify-center bg-[#1E3A2F] border border-[#2D5A47] flex-row gap-2"
        >
          <Calendar size={16} color="#F0F5F2" />
          <Text className="text-[#F0F5F2] font-bold text-sm">
            {property.property_type === 'bnb' 
              ? 'Reserve BnB Stay' 
              : 'Book Stay / Schedule Viewing'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modals */}
      <PropertyBookingModal
        visible={showBookingModal}
        property={property}
        onClose={() => setShowBookingModal(false)}
        isDark={isDark}
      />

      <ViewingGatePassModal
        visible={showGatePass}
        onClose={() => setShowGatePass(false)}
        propertyName={property.title}
      />

      <FloorplanMatrixModal
        visible={showFloorplan}
        onClose={() => setShowFloorplan(false)}
        propertyName={property.title}
      />

      <SubmeterBillingModal
        visible={showSubmeter}
        onClose={() => setShowSubmeter(false)}
      />

      <BnbAccessDispatchModal
        visible={showBnbDispatch}
        onClose={() => setShowBnbDispatch(false)}
        propertyName={property.title}
      />
    </View>
  );
}
