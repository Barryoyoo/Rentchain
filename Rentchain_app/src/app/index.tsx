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
import { publicAPI } from '../services/api';
import { BrandLogo } from '../components/ui/BrandLogo';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { Property360Viewer } from '../components/ui/Property360Viewer';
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
  Sparkles, 
  ChevronLeft, 
  ChevronRight, 
  Star, 
  Compass, 
  ArrowRight,
  Key,
  Tag,
  Palmtree,
  FileCheck,
  CheckCircle2
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

const CATEGORIES = [
  { id: 'all', label: 'All Listings' },
  { id: 'rental', label: '🔑 Rentals' },
  { id: 'bnb', label: '🌴 BnBs & Stays' },
  { id: 'sale', label: '🏷️ For Sale' },
  { id: 'apartment', label: '🏢 Apartments' },
  { id: 'commercial', label: '💼 Commercial' },
];

const ITEMS_PER_PAGE = 6;

export default function Index() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedProperty, setSelectedProperty] = useState<any>(null);
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [show360Mode, setShow360Mode] = useState(false);

  const fetchProperties = async () => {
    try {
      const response = await publicAPI.getProperties({});
      setProperties(response.data || []);
    } catch (error) {
      console.error('Failed to fetch public properties:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      fetchProperties();
    }
  }, [isAuthenticated]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProperties();
  };

  // Filtered properties
  const filteredProperties = useMemo(() => {
    return properties.filter(prop => {
      const isBnB = prop.property_type === 'bnb' || prop.property_type === 'short_term' || prop.listing_type === 'nightly' || prop.listing_type === 'bnb';
      const isSale = prop.listing_type === 'sale' || prop.listing_type === 'for_sale' || prop.property_type === 'sale' || prop.property_type === 'land';
      const isRental = !isBnB && !isSale;

      const matchesSearch = 
        prop.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        prop.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        prop.description?.toLowerCase().includes(searchTerm.toLowerCase());

      if (selectedCategory === 'all') return matchesSearch;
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
  }, [properties, searchTerm, selectedCategory]);

  // Pagination slice
  const totalPages = Math.ceil(filteredProperties.length / ITEMS_PER_PAGE) || 1;
  const paginatedProperties = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProperties.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProperties, currentPage]);

  // Reset to page 1 on filter/search change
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
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  const formatKES = (amount: number) => {
    return `KES ${Number(amount || 0).toLocaleString()}`;
  };

  const renderPropertyItem = ({ item }: { item: any }) => {
    const isBnB = item.property_type === 'bnb' || item.property_type === 'short_term' || item.listing_type === 'nightly' || item.listing_type === 'bnb';
    const isSale = item.listing_type === 'sale' || item.listing_type === 'for_sale' || item.property_type === 'sale' || item.property_type === 'land';
    const isRental = !isBnB && !isSale;

    const mainImage = item.images?.[0] || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000&auto=format&fit=crop&q=80';

    return (
      <TouchableOpacity
        onPress={() => setSelectedProperty(item)}
        activeOpacity={0.88}
        className={`mb-5 rounded-3xl overflow-hidden border shadow-lg ${
          isBnB 
            ? isDark ? 'bg-neutral-900 border-amber-500/30' : 'bg-white border-amber-300/80 shadow-amber-500/5'
            : isSale
            ? isDark ? 'bg-neutral-900 border-violet-500/30' : 'bg-white border-violet-300/80 shadow-violet-500/5'
            : isDark ? 'bg-neutral-900 border-emerald-500/20' : 'bg-white border-neutral-200'
        }`}
      >
        {/* Top Thumbnail Image */}
        <View className="relative h-56 w-full bg-neutral-800">
          <Image source={{ uri: mainImage }} className="w-full h-full" resizeMode="cover" />

          {/* Differentiated Listing Type Pill */}
          <View className="absolute top-3 left-3 flex-row items-center gap-1.5">
            {isBnB && (
              <View className="bg-amber-600 px-3 py-1.5 rounded-full shadow-md flex-row items-center gap-1">
                <Palmtree size={12} color="#fff" />
                <Text className="text-white font-black text-[10px] uppercase tracking-wider">BNB • Short Stay</Text>
              </View>
            )}
            {isSale && (
              <View className="bg-violet-600 px-3 py-1.5 rounded-full shadow-md flex-row items-center gap-1">
                <Tag size={12} color="#fff" />
                <Text className="text-white font-black text-[10px] uppercase tracking-wider">For Sale</Text>
              </View>
            )}
            {isRental && (
              <View className="bg-emerald-600 px-3 py-1.5 rounded-full shadow-md flex-row items-center gap-1">
                <Key size={12} color="#fff" />
                <Text className="text-white font-black text-[10px] uppercase tracking-wider">For Rent</Text>
              </View>
            )}
          </View>

          {/* Rating or Verification Badge */}
          <View className="absolute top-3 right-3 flex-row items-center px-2.5 py-1.5 rounded-xl shadow-md gap-1 bg-black/75 backdrop-blur-md border border-white/20">
            {isBnB ? (
              <>
                <Star size={12} color="#f59e0b" fill="#f59e0b" />
                <Text className="text-amber-400 font-black text-xs">9.8</Text>
                <Text className="text-white/80 text-[10px] font-bold">Superb</Text>
              </>
            ) : isSale ? (
              <>
                <FileCheck size={12} color="#a78bfa" />
                <Text className="text-violet-300 font-black text-[10px]">Title Deed Verified</Text>
              </>
            ) : (
              <>
                <ShieldCheck size={12} color="#10b981" />
                <Text className="text-emerald-400 font-black text-[10px]">Verified Landlord</Text>
              </>
            )}
          </View>

          {/* Bottom Floating Amenities / Features */}
          <View className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full border border-white/20 flex-row items-center gap-1.5">
            <Compass size={12} color={isBnB ? "#f59e0b" : isSale ? "#a78bfa" : "#10b981"} />
            <Text className="text-white text-[10px] font-bold">
              {isBnB ? 'Instant Booking • 360° Tour' : isSale ? 'Ready Title • 360° Tour' : '1 Mo. Deposit • 360° Tour'}
            </Text>
          </View>
        </View>

        {/* Card Details */}
        <View className="p-5">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 mr-2">
              <Text className={`font-black text-lg ${isDark ? 'text-white' : 'text-neutral-900'}`} numberOfLines={1}>
                {item.title}
              </Text>
              <View className="flex-row items-center mt-1">
                <MapPin size={13} color={isBnB ? "#f59e0b" : isSale ? "#8b5cf6" : "#10B981"} />
                <Text className={`text-xs ml-1 font-medium ${isDark ? 'text-white/60' : 'text-neutral-500'}`} numberOfLines={1}>
                  {item.location}
                </Text>
              </View>
            </View>

            {/* Price Box */}
            <View className="items-end">
              <Text className={`text-xl font-black ${
                isBnB ? 'text-amber-500' : isSale ? 'text-violet-500' : 'text-emerald-500'
              }`}>
                {formatKES(item.price)}
              </Text>
              <Text className={`text-[10px] font-bold ${isDark ? 'text-white/50' : 'text-neutral-500'}`}>
                {isBnB ? '/ night • taxes included' : isSale ? 'Purchase Price • Escrow' : '/ month • deposit req.'}
              </Text>
            </View>
          </View>

          {/* Key Amenities row */}
          <View className={`flex-row items-center justify-between mt-4 pt-3 border-t ${
            isDark ? 'border-white/10' : 'border-neutral-100'
          }`}>
            <View className="flex-row items-center gap-x-4">
              {item.bedrooms && (
                <View className="flex-row items-center gap-1">
                  <BedDouble size={14} color={isBnB ? "#f59e0b" : isSale ? "#8b5cf6" : "#10B981"} />
                  <Text className={`text-xs font-bold ${isDark ? 'text-white/80' : 'text-neutral-700'}`}>
                    {item.bedrooms} Bed
                  </Text>
                </View>
              )}
              {item.bathrooms && (
                <View className="flex-row items-center gap-1">
                  <Bath size={14} color={isBnB ? "#f59e0b" : isSale ? "#8b5cf6" : "#10B981"} />
                  <Text className={`text-xs font-bold ${isDark ? 'text-white/80' : 'text-neutral-700'}`}>
                    {item.bathrooms} Bath
                  </Text>
                </View>
              )}
            </View>

            <View className="flex-row items-center gap-1">
              <Text className={`font-black text-xs ${
                isBnB ? 'text-amber-500' : isSale ? 'text-violet-500' : 'text-emerald-500'
              }`}>
                {isBnB ? 'Book Stay' : isSale ? 'Buy Property' : 'Rent Now'}
              </Text>
              <ArrowRight size={14} color={isBnB ? "#f59e0b" : isSale ? "#8b5cf6" : "#10B981"} />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View className={`flex-1 ${isDark ? 'bg-neutral-950' : 'bg-neutral-50'}`}>
      {/* Top Header Bar */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 16) }}
        className="flex-row items-center justify-between px-5 pb-3 border-b border-white/5"
      >
        <BrandLogo />
        <View className="flex-row items-center gap-2">
          <TouchableOpacity 
            onPress={() => router.push('/(auth)/login' as any)}
            className={`flex-row items-center gap-1 px-3 py-2 rounded-xl border ${
              isDark ? 'bg-white/10 border-white/20' : 'bg-white border-neutral-300 shadow-sm'
            }`}
          >
            <LogIn size={15} color={isDark ? "#fff" : "#121614"} />
            <Text className={`font-bold text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>Sign In</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => router.push('/(auth)/register' as any)}
            className="flex-row items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 border border-emerald-500/30 shadow-sm"
          >
            <UserPlus size={15} color="#fff" />
            <Text className="font-bold text-xs text-white">Join</Text>
          </TouchableOpacity>

          <ThemeToggle />
        </View>
      </View>

      {/* Main Paginated Property List */}
      <FlatList
        data={paginatedProperties}
        renderItem={renderPropertyItem}
        keyExtractor={(item) => item.property_id || Math.random().toString()}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10B981" />
        }
        ListHeaderComponent={() => (
          <View className="mb-4">
            {/* Hero Badge */}
            <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 self-start mb-2">
              <Sparkles size={12} color="#10B981" />
              <Text className="text-emerald-500 font-black text-[10px] uppercase tracking-widest">
                Kenya's Verified Real Estate Network
              </Text>
            </View>

            <Text className={`font-black text-3xl leading-tight mb-1.5 ${
              isDark ? 'text-white' : 'text-neutral-900'
            }`}>
              Find Your <Text className="text-emerald-500">Perfect Space</Text>
            </Text>
            <Text className={`text-xs mb-4 ${isDark ? 'text-white/60' : 'text-neutral-600'}`}>
              Rentals, BNB holiday stays, and verified properties for sale.
            </Text>

            {/* Search Input Bar */}
            <View className={`border rounded-2xl px-4 py-3 flex-row items-center mb-3 shadow-sm ${
              isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
            }`}>
              <Search size={18} color="#10B981" />
              <TextInput
                className={`flex-1 ml-3 font-medium text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}
                placeholder="Search Kilimani, Westlands, Diani, Mombasa..."
                placeholderTextColor={isDark ? "#ffffff50" : "#94a3b8"}
                value={searchTerm}
                onChangeText={setSearchTerm}
              />
              {searchTerm ? (
                <TouchableOpacity onPress={() => setSearchTerm('')}>
                  <X size={16} color={isDark ? "#ffffff60" : "#64748b"} />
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
                    className={`px-4 py-2 rounded-2xl border ${
                      isActive 
                        ? 'bg-emerald-600 border-emerald-500 shadow-sm' 
                        : isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
                    }`}
                  >
                    <Text className={`text-xs font-bold ${
                      isActive ? 'text-white' : isDark ? 'text-white/70' : 'text-neutral-700'
                    }`}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Result Counter */}
            <View className="flex-row justify-between items-center px-1 mb-2">
              <Text className={`text-xs font-bold ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>
                Showing {paginatedProperties.length} of {filteredProperties.length} verified listings
              </Text>
              <Text className="text-emerald-500 text-xs font-black">
                Page {currentPage} of {totalPages}
              </Text>
            </View>
          </View>
        )}
        ListEmptyComponent={() => (
          !loading ? (
            <View className={`py-16 items-center justify-center border border-dashed rounded-3xl p-6 ${
              isDark ? 'border-white/15 bg-neutral-900/50' : 'border-neutral-200 bg-white'
            }`}>
              <Building2 size={42} color={isDark ? "#ffffff40" : "#94a3b8"} />
              <Text className={`font-bold text-base mt-3 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                No matching listings found
              </Text>
              <Text className={`text-xs mt-1 text-center ${isDark ? 'text-white/50' : 'text-neutral-500'}`}>
                Try adjusting your search query or selecting a different category filter.
              </Text>
            </View>
          ) : (
            <ActivityIndicator size="large" color="#10B981" className="mt-8" />
          )
        )}
        ListFooterComponent={() => (
          filteredProperties.length > ITEMS_PER_PAGE ? (
            <View className={`flex-row items-center justify-between pt-4 pb-12 border-t mt-2 ${
              isDark ? 'border-white/10' : 'border-neutral-200'
            }`}>
              <TouchableOpacity
                onPress={() => setCurrentPage(p => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className={`flex-row items-center px-4 py-2.5 rounded-2xl border ${
                  currentPage === 1 
                    ? 'opacity-40 border-transparent' 
                    : isDark ? 'bg-neutral-900 border-white/20' : 'bg-white border-neutral-300 shadow-sm'
                }`}
              >
                <ChevronLeft size={16} color={isDark ? "#fff" : "#121614"} />
                <Text className={`font-bold text-xs ml-1 ${isDark ? 'text-white' : 'text-neutral-900'}`}>Previous</Text>
              </TouchableOpacity>

              <Text className={`text-xs font-black ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
                Page {currentPage} of {totalPages}
              </Text>

              <TouchableOpacity
                onPress={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className={`flex-row items-center px-4 py-2.5 rounded-2xl border ${
                  currentPage === totalPages 
                    ? 'opacity-40 border-transparent' 
                    : isDark ? 'bg-neutral-900 border-white/20' : 'bg-white border-neutral-300 shadow-sm'
                }`}
              >
                <Text className={`font-bold text-xs mr-1 ${isDark ? 'text-white' : 'text-neutral-900'}`}>Next</Text>
                <ChevronRight size={16} color={isDark ? "#fff" : "#121614"} />
              </TouchableOpacity>
            </View>
          ) : null
        )}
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
          <View className={`flex-1 ${isDark ? 'bg-neutral-950' : 'bg-neutral-50'}`}>
            {/* Modal Header */}
            <View 
              style={{ paddingTop: Math.max(insets.top, 12) }}
              className={`flex-row items-center justify-between px-5 pb-3 border-b ${
                isDark ? 'bg-neutral-900 border-white/10' : 'bg-white border-neutral-200'
              }`}
            >
              <TouchableOpacity
                onPress={() => {
                  setSelectedProperty(null);
                  setShow360Mode(false);
                }}
                className={`w-9 h-9 rounded-full items-center justify-center border ${
                  isDark ? 'bg-white/10 border-white/15' : 'bg-neutral-100 border-neutral-300'
                }`}
              >
                <X size={18} color={isDark ? "#fff" : "#121614"} />
              </TouchableOpacity>

              <Text className={`font-black text-sm max-w-[200px] ${isDark ? 'text-white' : 'text-neutral-900'}`} numberOfLines={1}>
                {selectedProperty.title}
              </Text>

              {/* 360 View Toggle Pill */}
              <TouchableOpacity
                onPress={() => setShow360Mode(!show360Mode)}
                className={`flex-row items-center px-3 py-1.5 rounded-full border ${
                  show360Mode 
                    ? 'bg-emerald-600 border-emerald-400' 
                    : isDark ? 'bg-white/10 border-white/15' : 'bg-neutral-100 border-neutral-200'
                }`}
              >
                <Compass size={14} color={show360Mode ? "#fff" : "#10B981"} />
                <Text className={`text-[11px] font-black ml-1 ${show360Mode ? 'text-white' : 'text-emerald-500'}`}>
                  {show360Mode ? 'Photos' : '360° Tour'}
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
                  <Property360Viewer isDark={isDark} propertyTitle={selectedProperty.title} />
                </View>
              ) : (
                <View className="relative h-72 w-full bg-neutral-900">
                  <Image 
                    source={{ uri: selectedProperty.images?.[0] || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000&auto=format&fit=crop&q=80' }} 
                    className="w-full h-full" 
                    resizeMode="cover" 
                  />
                  <View className="absolute bottom-4 left-4 bg-black/70 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/20 flex-row items-center gap-1.5">
                    <Star size={14} color="#f59e0b" fill="#f59e0b" />
                    <Text className="text-white font-black text-xs">
                      {selectedProperty.property_type === 'bnb' ? '9.8 / 10 • Exceptional Stay' : '9.4 / 10 • Verified Space'}
                    </Text>
                  </View>
                </View>
              )}

              <View className="p-5">
                {/* Title & Price Header */}
                <View className="mb-4">
                  <Text className={`text-2xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                    {selectedProperty.title}
                  </Text>
                  <View className="flex-row items-center mt-1.5">
                    <MapPin size={15} color="#10B981" />
                    <Text className={`text-sm ml-1 font-medium ${isDark ? 'text-white/70' : 'text-neutral-600'}`}>
                      {selectedProperty.location}
                    </Text>
                  </View>
                </View>

                {/* Price & Booking Pill */}
                <View className={`p-4 rounded-3xl border mb-6 flex-row items-center justify-between shadow-md ${
                  isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
                }`}>
                  <View>
                    <Text className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-white/50' : 'text-neutral-500'}`}>
                      {selectedProperty.property_type === 'bnb' || selectedProperty.listing_type === 'nightly'
                        ? 'Nightly Stay Rate' 
                        : selectedProperty.listing_type === 'sale'
                        ? 'Total Purchase Price'
                        : 'Monthly Rental Rate'}
                    </Text>
                    <Text className={`text-2xl font-black ${
                      selectedProperty.property_type === 'bnb' ? 'text-amber-500' : selectedProperty.listing_type === 'sale' ? 'text-violet-500' : 'text-emerald-500'
                    }`}>
                      {formatKES(selectedProperty.price)}
                    </Text>
                    <Text className={`text-[10px] ${isDark ? 'text-white/40' : 'text-neutral-400'}`}>
                      {selectedProperty.property_type === 'bnb'
                        ? 'Includes cleaning & municipal taxes'
                        : selectedProperty.listing_type === 'sale'
                        ? 'Freehold / Leasehold escrow protected'
                        : 'Includes service charge & security deposit'}
                    </Text>
                  </View>

                  <View className="px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex-row items-center gap-1">
                    <ShieldCheck size={14} color="#10B981" />
                    <Text className="text-emerald-500 font-black text-xs">Blockchain Verified</Text>
                  </View>
                </View>

                {/* Specifications Grid */}
                <View className="flex-row flex-wrap justify-between gap-y-3 mb-6">
                  {selectedProperty.bedrooms && (
                    <View className={`w-[48%] p-3.5 rounded-2xl border flex-row items-center gap-2.5 ${
                      isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200 shadow-sm'
                    }`}>
                      <BedDouble size={18} color="#10B981" />
                      <View>
                        <Text className={`text-xs font-bold ${isDark ? 'text-white' : 'text-neutral-900'}`}>{selectedProperty.bedrooms}</Text>
                        <Text className={`text-[10px] ${isDark ? 'text-white/50' : 'text-neutral-500'}`}>Bedrooms</Text>
                      </View>
                    </View>
                  )}
                  {selectedProperty.bathrooms && (
                    <View className={`w-[48%] p-3.5 rounded-2xl border flex-row items-center gap-2.5 ${
                      isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200 shadow-sm'
                    }`}>
                      <Bath size={18} color="#10B981" />
                      <View>
                        <Text className={`text-xs font-bold ${isDark ? 'text-white' : 'text-neutral-900'}`}>{selectedProperty.bathrooms}</Text>
                        <Text className={`text-[10px] ${isDark ? 'text-white/50' : 'text-neutral-500'}`}>Bathrooms</Text>
                      </View>
                    </View>
                  )}
                </View>

                {/* Description */}
                <View className="mb-6">
                  <Text className={`text-base font-black mb-2 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                    Overview & Description
                  </Text>
                  <Text className={`text-sm leading-relaxed ${isDark ? 'text-white/70' : 'text-neutral-600'}`}>
                    {selectedProperty.description || 'Spacious, well-finished and conveniently located property verified by RentChain.'}
                  </Text>
                </View>

                {/* Blockchain Immutable Verification Badge */}
                {selectedProperty.title_deed_number && (
                  <View className={`p-4 rounded-2xl border mb-6 flex-row items-center gap-3 ${
                    isDark ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-emerald-50 border-emerald-200'
                  }`}>
                    <ShieldCheck size={24} color="#10B981" />
                    <View className="flex-1">
                      <Text className="text-emerald-500 font-black text-xs uppercase tracking-wider">
                        Deed & Registry Verified
                      </Text>
                      <Text className={`text-xs font-mono mt-0.5 ${isDark ? 'text-white/80' : 'text-neutral-800'}`}>
                        Ref: {selectedProperty.title_deed_number}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </ScrollView>

            {/* Bottom Booking & Contact Bar */}
            <View 
              style={{ paddingBottom: Math.max(insets.bottom + 8, 16) }}
              className={`p-4 border-t flex-row items-center gap-3 ${
                isDark ? 'bg-neutral-900 border-white/10' : 'bg-white border-neutral-200 shadow-xl'
              }`}
            >
              {selectedProperty.agent_phone ? (
                <TouchableOpacity
                  onPress={() => Linking.openURL(`tel:${selectedProperty.agent_phone}`)}
                  className={`w-12 h-12 rounded-2xl items-center justify-center border ${
                    isDark ? 'bg-white/10 border-white/20' : 'bg-neutral-100 border-neutral-300'
                  }`}
                >
                  <Phone size={20} color="#10B981" />
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                onPress={() => {
                  const isBnB = selectedProperty.property_type === 'bnb' || selectedProperty.listing_type === 'nightly';
                  const isSale = selectedProperty.listing_type === 'sale';

                  Alert.alert(
                    isBnB ? 'Reserve BNB Stay' : isSale ? 'Purchase / Escrow Inquiry' : 'Lease Application',
                    `Would you like to initiate inquiry / checkout for ${selectedProperty.title}?`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { 
                        text: 'Proceed', 
                        onPress: () => {
                          Alert.alert('Inquiry Sent', 'The verified property manager has been notified and will contact you.');
                          setSelectedProperty(null);
                        }
                      }
                    ]
                  );
                }}
                className={`flex-1 py-3.5 rounded-2xl items-center justify-center shadow-lg active:scale-95 border ${
                  selectedProperty.property_type === 'bnb' 
                    ? 'bg-amber-600 border-amber-500/30'
                    : selectedProperty.listing_type === 'sale'
                    ? 'bg-violet-600 border-violet-500/30'
                    : 'bg-emerald-600 border-emerald-500/30'
                }`}
              >
                <Text className="text-white font-black text-base">
                  {selectedProperty.property_type === 'bnb' 
                    ? 'Book This BNB Stay' 
                    : selectedProperty.listing_type === 'sale'
                    ? 'Inquire to Buy & Escrow'
                    : 'Apply for Lease'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}
