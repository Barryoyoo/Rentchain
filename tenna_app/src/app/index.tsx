import React, { useEffect, useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  ActivityIndicator, 
  FlatList, 
  TouchableOpacity, 
  RefreshControl, 
  TextInput, 
  ScrollView, 
  Modal, 
  Image, 
  Alert, 
  Dimensions, 
  Linking 
} from 'react-native';
import { router, useRootNavigationState } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { useAppTheme } from '../contexts/ThemeContext';
import { useSaved } from '../contexts/SavedContext';
import { publicAPI } from '../services/api';
import { BrandLogo } from '../components/ui/BrandLogo';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { Property360Viewer } from '../components/ui/Property360Viewer';
import { PropertyBookingModal } from '../components/ui/PropertyBookingModal';
import { AiAssistantModal } from '../components/ui/AiAssistantModal';
import { MaintenanceReporterModal } from '../components/ui/MaintenanceReporterModal';
import { MoveInOutChecklistModal } from '../components/ui/MoveInOutChecklistModal';
import { ScamPreventionBanner } from '../components/ui/LandRegistryShieldBadge';
import { PropertyListSkeleton } from '../components/ui/SkeletonSuite';
import { SecurityService } from '../services/security';
import { CacheService } from '../services/cache';
import { 
  MapPin, 
  Search, 
  LogIn, 
  UserPlus, 
  BedDouble, 
  Bath, 
  ShieldCheck, 
  Building2, 
  X, 
  Phone, 
  ChevronLeft, 
  ChevronRight, 
  Compass, 
  ArrowRight,
  Heart,
  Wrench,
  ClipboardCheck,
  Fingerprint
} from 'lucide-react-native';
import { Sparkle, WhatsappLogo } from 'phosphor-react-native';

const { width } = Dimensions.get('window');

const CATEGORIES = [
  { id: 'all', label: 'All Listings' },
  { id: 'saved', label: 'Saved Wishlist' },
  { id: 'rental', label: 'Rentals' },
  { id: 'bnb', label: 'Short Stays & BnB' },
  { id: 'sale', label: 'For Sale' },
  { id: 'apartment', label: 'Apartments' },
  { id: 'commercial', label: 'Commercial' },
];

const ITEMS_PER_PAGE = 6;

export default function Index() {
  const { isAuthenticated, loading: authLoading, checkAuth } = useAuth();
  const { isDark } = useAppTheme();
  const { isSaved, toggleSave, savedIds } = useSaved();
  const insets = useSafeAreaInsets();

  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedProperty, setSelectedProperty] = useState<any>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showAiAssistant, setShowAiAssistant] = useState(false);
  const [showMaintenance, setShowMaintenance] = useState(false);
  const [showMoveInspection, setShowMoveInspection] = useState(false);
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [show360Mode, setShow360Mode] = useState(false);

  const fetchProperties = async () => {
    try {
      const response = await publicAPI.getProperties({});
      const raw = response.data;
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw?.properties) ? raw.properties : []));
      setProperties(list);
      await CacheService.properties.set(list);
    } catch (error) {
      console.error('Failed to fetch public properties:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    // 1. Instant load from offline cache in 0ms!
    CacheService.properties.get(2880).then((cached) => {
      if (cached && cached.length > 0) {
        setProperties(cached);
        setLoading(false);
      }
    });

    // 2. Fetch fresh listings in background
    fetchProperties();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProperties();
  };

  // Quick Biometric Sign In (Device-Bound)
  const handleBiometricLogin = async () => {
    const deviceInfo = await SecurityService.getEnrolledDeviceInfo();
    if (!deviceInfo.enrolled) {
      Alert.alert(
        'Biometric Login',
        'Biometric sign-in is not yet set up for this specific device. Please sign in with your email and password, then enable biometrics in your Account Settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In', onPress: () => router.push('/(auth)/login' as any) }
        ]
      );
      return;
    }

    const result = await SecurityService.authenticateAndUnlockDevice();
    if (result.success) {
      await checkAuth();
      router.replace('/(dashboard)');
    } else if (result.error && !result.error.includes('cancelled')) {
      Alert.alert('Authentication Failed', result.error);
    }
  };

  // Filtered properties
  const filteredProperties = useMemo(() => {
    const list = Array.isArray(properties) ? properties : [];
    return list.filter(prop => {
      if (!prop) return false;
      const propId = prop.property_id || prop.id;
      const isBnB = prop.property_type === 'bnb' || prop.property_type === 'short_term' || prop.listing_type === 'nightly' || prop.listing_type === 'bnb';
      const isSale = prop.listing_type === 'sale' || prop.listing_type === 'for_sale' || prop.property_type === 'sale' || prop.property_type === 'land';
      const isRental = !isBnB && !isSale;

      const locStr = typeof prop.location === 'object' && prop.location !== null
        ? `${prop.location.address || ''} ${prop.location.city || ''} ${prop.location.neighborhood || ''}`
        : String(prop.location || '');

      const matchesSearch = 
        (prop.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        locStr.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (prop.description || '').toLowerCase().includes(searchTerm.toLowerCase());

      if (selectedCategory === 'all') return matchesSearch;
      if (selectedCategory === 'saved') return matchesSearch && savedIds.includes(propId);
      if (selectedCategory === 'bnb') return matchesSearch && isBnB;
      if (selectedCategory === 'sale') return matchesSearch && isSale;
      if (selectedCategory === 'rental') return matchesSearch && isRental;
      if (selectedCategory === 'apartment') {
        return matchesSearch && (prop.property_type === 'apartment' || prop.title?.toLowerCase().includes('apartment'));
      }
      if (selectedCategory === 'commercial') {
        return matchesSearch && prop.property_type === 'commercial';
      }
      return matchesSearch;
    });
  }, [properties, searchTerm, selectedCategory, savedIds]);

  // Pagination slice
  const totalPages = Math.ceil(filteredProperties.length / ITEMS_PER_PAGE) || 1;
  const paginatedProperties = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProperties.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProperties, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (!navigationState?.key) return;
    if (!authLoading && isAuthenticated) {
      router.replace('/(dashboard)');
    }
  }, [navigationState?.key, isAuthenticated, authLoading]);

  if (authLoading || isAuthenticated) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
        <ActivityIndicator size="large" color="#1E3A2F" />
      </View>
    );
  }

  const formatKES = (amount: number) => {
    return `KES ${Number(amount || 0).toLocaleString()}`;
  };

  const renderPropertyItem = ({ item }: { item: any }) => {
    const propId = item.property_id || item.id;
    const isBnB = item.property_type === 'bnb' || item.property_type === 'short_term' || item.listing_type === 'nightly' || item.listing_type === 'bnb';
    const isSale = item.listing_type === 'sale' || item.listing_type === 'for_sale' || item.property_type === 'sale' || item.property_type === 'land';
    const saved = isSaved(propId);

    const mainImage = item.images?.[0] || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000&auto=format&fit=crop&q=80';

    return (
      <TouchableOpacity
        onPress={() => setSelectedProperty(item)}
        activeOpacity={0.88}
        className={`mb-5 rounded-2xl overflow-hidden border shadow-sm ${
          isDark 
            ? 'bg-[#141A17] border-[#222E27]' 
            : 'bg-white border-[#E2E8E4]'
        }`}
      >
        {/* Top Thumbnail Image */}
        <View className="relative h-56 w-full bg-neutral-800">
          <Image source={{ uri: mainImage }} className="w-full h-full" resizeMode="cover" />

          {/* Listing Type Pill */}
          <View className="absolute top-3 left-3">
            <View className="bg-black/75 px-3 py-1.5 rounded-lg border border-white/10">
              <Text className="text-white font-semibold text-[10px] uppercase tracking-wider">
                {isBnB ? 'Short Stay' : isSale ? 'For Sale' : 'For Rent'}
              </Text>
            </View>
          </View>

          {/* Top Right Actions (Favorite & Verified) */}
          <View className="absolute top-3 right-3 flex-row items-center gap-2">
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation?.();
                toggleSave(propId);
              }}
              className={`w-8 h-8 rounded-full items-center justify-center ${
                saved ? 'bg-rose-600' : 'bg-black/75 border border-white/10'
              }`}
            >
              <Heart size={14} color="#fff" fill={saved ? '#fff' : 'transparent'} />
            </TouchableOpacity>

            <View className="flex-row items-center px-2.5 py-1.5 rounded-lg bg-black/75 border border-white/10 gap-1.5">
              <ShieldCheck size={12} color="#A3C9B6" />
              <Text className="text-white/90 font-medium text-[10px]">Verified</Text>
            </View>
          </View>

          {/* Bottom Floating Tour Indicator */}
          <View className="absolute bottom-3 left-3 bg-black/75 px-3 py-1 rounded-md border border-white/10 flex-row items-center gap-1.5">
            <Compass size={11} color="#A3C9B6" />
            <Text className="text-white/90 text-[10px] font-medium">
              360° Video Tour Available
            </Text>
          </View>
        </View>

        {/* Card Details */}
        <View className="p-4">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 mr-3">
              <Text className={`font-bold text-base ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`} numberOfLines={1}>
                {item.title}
              </Text>
              <View className="flex-row items-center mt-1">
                <MapPin size={12} color={isDark ? "#8C9B93" : "#637069"} />
                <Text className={`text-xs ml-1 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`} numberOfLines={1}>
                  {item.location}
                </Text>
              </View>
            </View>

            {/* Price Box */}
            <View className="items-end">
              <Text className={`text-lg font-bold ${
                isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'
              }`}>
                {formatKES(item.price)}
              </Text>
              <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                {isBnB ? 'per night' : isSale ? 'guide price' : 'per month'}
              </Text>
            </View>
          </View>

          {/* Key Amenities row */}
          <View className={`flex-row items-center justify-between mt-3.5 pt-3 border-t ${
            isDark ? 'border-[#222E27]' : 'border-[#EEF2EF]'
          }`}>
            <View className="flex-row items-center gap-x-4">
              {item.bedrooms && (
                <View className="flex-row items-center gap-1">
                  <BedDouble size={13} color={isDark ? "#8C9B93" : "#637069"} />
                  <Text className={`text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                    {item.bedrooms} Bed
                  </Text>
                </View>
              )}
              {item.bathrooms && (
                <View className="flex-row items-center gap-1">
                  <Bath size={13} color={isDark ? "#8C9B93" : "#637069"} />
                  <Text className={`text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                    {item.bathrooms} Bath
                  </Text>
                </View>
              )}
            </View>

            <View className="flex-row items-center gap-1">
              <Text className={`text-xs font-semibold ${
                isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'
              }`}>
                View Details
              </Text>
              <ArrowRight size={13} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
      {/* Top Header Bar */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 16) }}
        className={`flex-row items-center justify-between px-5 pb-3 border-b ${
          isDark ? 'bg-[#0E1210] border-[#1C2520]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
        }`}
      >
        <BrandLogo />
        <View className="flex-row items-center gap-2">
          {/* Biometric Quick Sign In */}
          <TouchableOpacity 
            onPress={handleBiometricLogin}
            className={`w-9 h-9 rounded-xl items-center justify-center border ${
              isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
            }`}
          >
            <Fingerprint size={16} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => router.push('/(auth)/login' as any)}
            className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
              isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
            }`}
          >
            <LogIn size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
            <Text className={`font-semibold text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>Sign In</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => router.push('/(auth)/register' as any)}
            className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1E3A2F] border border-[#2D5A47]"
          >
            <UserPlus size={14} color="#F0F5F2" />
            <Text className="font-semibold text-xs text-[#F0F5F2]">Join</Text>
          </TouchableOpacity>

          <ThemeToggle />
        </View>
      </View>

      {/* Main Paginated Property List */}
      {(() => {
        const AnyFlatList = FlatList as any;
        return (
          <AnyFlatList
            data={paginatedProperties}
            renderItem={renderPropertyItem}
            keyExtractor={(item: any) => item.property_id || Math.random().toString()}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 90 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1E3A2F" />
        }
        ListHeaderComponent={() => (
          <View className="mb-4">
            <Text className={`font-bold text-2xl tracking-tight mb-1 ${
              isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
            }`}>
              Verified Properties
            </Text>
            <Text className={`text-xs mb-4 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
              Residential leases, short-stay BnBs, and verified sales in Kenya.
            </Text>

            {/* Quick Action Tools Bar */}
            <View className="flex-row gap-2 mb-3">
              <TouchableOpacity
                onPress={() => setShowMaintenance(true)}
                className={`flex-1 py-2 px-2.5 rounded-xl border flex-row items-center justify-center gap-1.5 ${
                  isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                }`}
              >
                <Wrench size={13} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                <Text className={`text-[11px] font-bold ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>Report Repair</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowMoveInspection(true)}
                className={`flex-1 py-2 px-2.5 rounded-xl border flex-row items-center justify-center gap-1.5 ${
                  isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                }`}
              >
                <ClipboardCheck size={13} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                <Text className={`text-[11px] font-bold ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>Inspection Sign-Off</Text>
              </TouchableOpacity>
            </View>

            {/* Scam Prevention & Verification Shield Banner */}
            <ScamPreventionBanner />

            {/* Search Input Bar */}
            <View className={`border rounded-xl px-3.5 py-2.5 flex-row items-center mb-3 ${
              isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
            }`}>
              <Search size={16} color={isDark ? "#8C9B93" : "#637069"} />
              <TextInput
                className={`flex-1 ml-2.5 text-xs ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}
                placeholder="Search Kilimani, Westlands, Diani, Mombasa..."
                placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                value={searchTerm}
                onChangeText={setSearchTerm}
              />
              {searchTerm ? (
                <TouchableOpacity onPress={() => setSearchTerm('')}>
                  <X size={15} color={isDark ? "#8C9B93" : "#637069"} />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Category Filter Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-x-2 py-1 mb-3">
              {CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-lg border ${
                      isActive 
                        ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                        : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                    }`}
                  >
                    <Text className={`text-xs font-medium ${
                      isActive 
                        ? 'text-[#F0F5F2]' 
                        : isDark ? 'text-[#8C9B93]' : 'text-[#4A5750]'
                    }`}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Result Counter */}
            <View className="flex-row justify-between items-center px-1 mb-2">
              <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                {filteredProperties.length} verified listings
              </Text>
              <Text className={`text-xs font-medium ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                Page {currentPage} of {totalPages}
              </Text>
            </View>
          </View>
        )}
        ListEmptyComponent={() => (
          !loading ? (
            <View className={`py-14 items-center justify-center border border-dashed rounded-2xl p-6 ${
              isDark ? 'border-[#222E27] bg-[#141A17]/40' : 'border-[#E2E8E4] bg-white'
            }`}>
              <Building2 size={36} color={isDark ? "#5C6B63" : "#94A39B"} />
              <Text className={`font-bold text-sm mt-3 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                No matching listings found
              </Text>
              <Text className={`text-xs mt-1 text-center ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                Try adjusting your search criteria or category filter.
              </Text>
            </View>
          ) : (
            <PropertyListSkeleton count={4} />
          )
        )}
        ListFooterComponent={() => (
          filteredProperties.length > ITEMS_PER_PAGE ? (
            <View className={`flex-row items-center justify-between pt-4 pb-12 border-t mt-2 ${
              isDark ? 'border-[#1C2520]' : 'border-[#E4E9E5]'
            }`}>
              <TouchableOpacity
                onPress={() => setCurrentPage(p => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className={`flex-row items-center px-3.5 py-2 rounded-xl border ${
                  currentPage === 1 
                    ? 'opacity-40 border-transparent' 
                    : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#D6DDD8]'
                }`}
              >
                <ChevronLeft size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
                <Text className={`font-semibold text-xs ml-1 ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>Previous</Text>
              </TouchableOpacity>

              <Text className={`text-xs font-medium ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                Page {currentPage} of {totalPages}
              </Text>

              <TouchableOpacity
                onPress={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className={`flex-row items-center px-3.5 py-2 rounded-xl border ${
                  currentPage === totalPages 
                    ? 'opacity-40 border-transparent' 
                    : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#D6DDD8]'
                }`}
              >
                <Text className={`font-semibold text-xs mr-1 ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>Next</Text>
                <ChevronRight size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
              </TouchableOpacity>
            </View>
          ) : null
        )}
      />
    );
  })()}

      {/* Floating AI Assistant Trigger Button */}
      <TouchableOpacity
        onPress={() => {
          SecurityService.triggerHaptic('light');
          setShowAiAssistant(true);
        }}
        className="absolute bottom-6 right-5 w-14 h-14 rounded-full bg-[#1E3A2F] border-2 border-[#2D5A47] items-center justify-center shadow-2xl active:scale-95"
      >
        <Sparkle size={24} weight="fill" color="#A3C9B6" />
      </TouchableOpacity>

      {/* AI Assistant Modal */}
      <AiAssistantModal
        visible={showAiAssistant}
        onClose={() => setShowAiAssistant(false)}
      />

      {/* Maintenance Reporter Modal */}
      <MaintenanceReporterModal
        visible={showMaintenance}
        onClose={() => setShowMaintenance(false)}
      />

      {/* Move-in / Move-out Inspection Modal */}
      <MoveInOutChecklistModal
        visible={showMoveInspection}
        onClose={() => setShowMoveInspection(false)}
      />

      {/* Property Details Modal with Virtual 360 Tour */}
      <Modal
        visible={!!selectedProperty}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          setSelectedProperty(null);
          setShow360Mode(false);
        }}
      >
        {selectedProperty && (
          <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
            {/* Modal Header */}
            <View 
              style={{ paddingTop: Math.max(insets.top, 12) }}
              className={`flex-row items-center justify-between px-5 pb-3 border-b ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              <TouchableOpacity
                onPress={() => {
                  setSelectedProperty(null);
                  setShow360Mode(false);
                }}
                className={`w-8 h-8 rounded-lg items-center justify-center border ${
                  isDark ? 'bg-[#1E2522] border-[#2A3530]' : 'bg-[#F0F4F1] border-[#D6DDD8]'
                }`}
              >
                <X size={16} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
              </TouchableOpacity>

              <Text className={`font-bold text-sm max-w-[200px] ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`} numberOfLines={1}>
                {selectedProperty.title}
              </Text>

              {/* 360 View Toggle Pill */}
              <TouchableOpacity
                onPress={() => setShow360Mode(!show360Mode)}
                className={`flex-row items-center px-3 py-1.5 rounded-lg border ${
                  show360Mode 
                    ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                    : isDark ? 'bg-[#1E2522] border-[#2A3530]' : 'bg-[#F0F4F1] border-[#D6DDD8]'
                }`}
              >
                <Compass size={13} color={show360Mode ? "#F0F5F2" : isDark ? "#A3C9B6" : "#1E3A2F"} />
                <Text className={`text-[11px] font-semibold ml-1 ${show360Mode ? 'text-[#F0F5F2]' : isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                  {show360Mode ? 'Photos' : '360° Video'}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView 
              className="flex-1" 
              contentContainerStyle={{ paddingBottom: 120 }}
              showsVerticalScrollIndicator={false}
            >
              {/* 360 Virtual Tour or Photo Gallery */}
              {show360Mode ? (
                <View className="px-4 pt-4">
                  <Property360Viewer 
                    isDark={isDark} 
                    propertyTitle={selectedProperty.title} 
                    videoUrl={selectedProperty.video_url || selectedProperty.video || selectedProperty.tour_url}
                  />
                </View>
              ) : (
                <View className="relative h-72 w-full bg-neutral-900">
                  <Image 
                    source={{ uri: selectedProperty.images?.[0] || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000&auto=format&fit=crop&q=80' }} 
                    className="w-full h-full" 
                    resizeMode="cover" 
                  />
                  <View className="absolute bottom-3 left-3 bg-black/80 px-3 py-1 rounded-md border border-white/10 flex-row items-center gap-1.5">
                    <ShieldCheck size={13} color="#A3C9B6" />
                    <Text className="text-white text-xs font-medium">
                      Verified Property
                    </Text>
                  </View>
                </View>
              )}

              <View className="p-4">
                {/* Title & Price Header */}
                <View className="mb-4">
                  <Text className={`text-xl font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                    {selectedProperty.title}
                  </Text>
                  <View className="flex-row items-center mt-1">
                    <MapPin size={13} color={isDark ? "#8C9B93" : "#637069"} />
                    <Text className={`text-xs ml-1 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                      {selectedProperty.location}
                    </Text>
                  </View>
                </View>

                {/* Price & Status Box */}
                <View className={`p-4 rounded-xl border mb-5 flex-row items-center justify-between ${
                  isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                }`}>
                  <View>
                    <Text className={`text-[10px] font-semibold uppercase tracking-wider ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                      {selectedProperty.property_type === 'bnb' || selectedProperty.listing_type === 'nightly'
                        ? 'Nightly Rate' 
                        : selectedProperty.listing_type === 'sale'
                        ? 'Purchase Price'
                        : 'Monthly Rental'}
                    </Text>
                    <Text className={`text-xl font-bold mt-0.5 ${
                      isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'
                    }`}>
                      {formatKES(selectedProperty.price)}
                    </Text>
                  </View>

                  <View className={`px-3 py-1 rounded-md border ${
                    isDark ? 'bg-[#1E3A2F]/40 border-[#2D5A47]' : 'bg-[#1E3A2F]/10 border-[#1E3A2F]/20'
                  }`}>
                    <Text className={`text-xs font-semibold ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                      {selectedProperty.status || 'Available'}
                    </Text>
                  </View>
                </View>

                {/* Specifications Grid */}
                <View className="flex-row flex-wrap justify-between gap-y-2.5 mb-5">
                  {selectedProperty.bedrooms && (
                    <View className={`w-[48%] p-3 rounded-xl border flex-row items-center gap-2.5 ${
                      isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                    }`}>
                      <BedDouble size={16} color={isDark ? "#8C9B93" : "#637069"} />
                      <View>
                        <Text className={`text-xs font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>{selectedProperty.bedrooms}</Text>
                        <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Bedrooms</Text>
                      </View>
                    </View>
                  )}
                  {selectedProperty.bathrooms && (
                    <View className={`w-[48%] p-3 rounded-xl border flex-row items-center gap-2.5 ${
                      isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                    }`}>
                      <Bath size={16} color={isDark ? "#8C9B93" : "#637069"} />
                      <View>
                        <Text className={`text-xs font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>{selectedProperty.bathrooms}</Text>
                        <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>Bathrooms</Text>
                      </View>
                    </View>
                  )}
                </View>

                {/* Description */}
                <View className="mb-5">
                  <Text className={`text-sm font-bold mb-1.5 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                    Description
                  </Text>
                  <Text className={`text-xs leading-relaxed ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                    {selectedProperty.description || 'Verified property managed on the Tenna platform.'}
                  </Text>
                </View>

                {/* Title Deed Registry Verification */}
                {selectedProperty.title_deed_number && (
                  <View className={`p-3.5 rounded-xl border mb-5 flex-row items-center gap-2.5 ${
                    isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-[#F0F4F1] border-[#D6DDD8]'
                  }`}>
                    <ShieldCheck size={20} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
                    <View className="flex-1">
                      <Text className={`font-semibold text-xs uppercase tracking-wider ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                        Land Registry Verified
                      </Text>
                      <Text className={`text-xs mt-0.5 ${isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'}`}>
                        Land Title: {selectedProperty.title_deed_number}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </ScrollView>

            {/* Bottom Booking & WhatsApp Contact Bar */}
            <View 
              style={{ paddingBottom: Math.max(insets.bottom + 8, 16) }}
              className={`p-4 border-t flex-row items-center gap-3 ${
                isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
              }`}
            >
              {selectedProperty.agent_phone ? (
                <TouchableOpacity
                  onPress={() => {
                    const phone = selectedProperty.agent_phone.replace(/[^0-9]/g, '');
                    const msg = encodeURIComponent(`Hello, I am inquiring about ${selectedProperty.title} on Tenna.`);
                    Linking.openURL(`https://wa.me/${phone}?text=${msg}`);
                  }}
                  className="w-12 h-12 rounded-xl bg-emerald-600/20 border border-emerald-500/30 items-center justify-center active:scale-95"
                >
                  <WhatsappLogo size={20} weight="fill" color="#A3C9B6" />
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                onPress={() => setShowBookingModal(true)}
                className="flex-1 py-3.5 rounded-xl items-center justify-center bg-[#1E3A2F] border border-[#2D5A47] active:scale-95"
              >
                <Text className="text-[#F0F5F2] font-bold text-sm">
                  {selectedProperty.property_type === 'bnb' 
                    ? 'Reserve BnB Stay' 
                    : selectedProperty.listing_type === 'sale'
                    ? 'Inquire to Purchase'
                    : 'Book / Schedule Viewing'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>

      {/* Full Property Booking & Viewing Modal */}
      {selectedProperty && (
        <PropertyBookingModal
          visible={showBookingModal}
          property={selectedProperty}
          onClose={() => setShowBookingModal(false)}
          isDark={isDark}
        />
      )}
    </View>
  );
}
