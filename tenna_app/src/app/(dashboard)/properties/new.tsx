import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert, 
  Image 
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { propertiesAPI } from '../../../services/api';
import { filesAPI } from '../../../services/files';
import { resolveImageUrl } from '../../../services/client';
import { 
  ArrowLeft, 
  Save, 
  Building2, 
  Plus, 
  Trash2, 
  Check, 
  Sparkles,
  Layers,
  Camera,
  ImagePlus,
  X,
  Star,
  Link
} from 'lucide-react-native';

const PROPERTY_TYPES = [
  { id: 'residential', label: 'Residential' },
  { id: 'apartment', label: 'Apartment' },
  { id: 'bnb', label: 'BnB / Short Stay' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'bedsitter', label: 'Bedsitter' },
  { id: 'villa', label: 'Villa' },
];

const AMENITIES_LIST = [
  { id: 'parking', label: 'Parking' },
  { id: 'security', label: '24/7 Security' },
  { id: 'gym', label: 'Gym' },
  { id: 'swimming_pool', label: 'Swimming Pool' },
  { id: 'elevator', label: 'Elevator' },
  { id: 'garden', label: 'Garden' },
  { id: 'fiber_internet', label: 'Fiber Internet' },
  { id: 'backup_power', label: 'Backup Power' },
  { id: 'water_tank', label: 'Water Tank' },
  { id: 'servant_quarters', label: 'Servant Quarters' },
];

export default function PropertyFormScreen() {
  const { id } = useLocalSearchParams();
  const { isAdmin, isAgent, user } = useAuth();
  const { isDark } = useAppTheme();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [fetchingProperty, setFetchingProperty] = useState(isEditing);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [manualImageUrl, setManualImageUrl] = useState('');

  const [formData, setFormData] = useState<any>({
    title: '',
    title_deed_number: '',
    location: '',
    property_type: 'residential',
    listing_type: 'rent',
    price: '',
    description: '',
    amenities: [] as string[],
    images: [] as string[],
    rooms: [] as any[],
    water_billing_mode: 'fixed',
    water_meter_rate: '',
    default_charges: {
      water: '',
      electricity: '',
      service_charge: '',
      wifi: '',
      garbage: '',
      security: '',
    },
    billing_date: '5',
    paybill_number: '',
    account_number: '',
    agent_name: user?.name || '',
    agent_email: user?.email || '',
    agent_phone: (user as any)?.phone_number || '',
  });

  const [newRoom, setNewRoom] = useState({ room_number: '', rent_amount: '', deposit_amount: '' });

  useEffect(() => {
    if (isEditing) {
      fetchProperty();
    }
  }, [id]);

  const fetchProperty = async () => {
    try {
      const response = await propertiesAPI.getById(id);
      const property = response.data;
      setFormData({
        title: property.title || '',
        title_deed_number: property.title_deed_number || '',
        location: property.location || '',
        property_type: property.property_type || 'residential',
        listing_type: property.listing_type || 'rent',
        price: property.price?.toString() || '',
        description: property.description || '',
        amenities: property.amenities || [],
        images: Array.isArray(property.images) ? property.images.filter(Boolean) : [],
        rooms: property.rooms || [],
        water_billing_mode: property.water_billing_mode || 'fixed',
        water_meter_rate: property.water_meter_rate?.toString() || '',
        default_charges: property.default_charges || {
          water: '',
          electricity: '',
          service_charge: '',
          wifi: '',
          garbage: '',
          security: '',
        },
        billing_date: property.billing_date?.toString() || '5',
        paybill_number: property.paybill_number || '',
        account_number: property.account_number || '',
        agent_name: property.agent_name || user?.name || '',
        agent_email: property.agent_email || user?.email || '',
        agent_phone: property.agent_phone || '',
      });
    } catch (err) {
      Alert.alert('Error', 'Failed to load property details');
      router.back();
    } finally {
      setFetchingProperty(false);
    }
  };

  const toggleAmenity = (amenityId: string) => {
    setFormData((prev: any) => {
      const current = prev.amenities || [];
      if (current.includes(amenityId)) {
        return { ...prev, amenities: current.filter((a: string) => a !== amenityId) };
      } else {
        return { ...prev, amenities: [...current, amenityId] };
      }
    });
  };

  // Image Picking & Camera Handlers
  const pickImagesFromGallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Required', 'Photo library access is needed to select property images.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setUploadingImage(true);
        const newUrls: string[] = [];
        for (const asset of result.assets) {
          const fileData = {
            uri: asset.uri,
            name: asset.fileName || `prop_${Date.now()}.jpg`,
            type: asset.mimeType || 'image/jpeg',
          };
          const res = await filesAPI.upload(fileData);
          const uploadedUrl = res.data?.url || (res.data?.urls && res.data.urls[0]);
          if (uploadedUrl) {
            newUrls.push(uploadedUrl);
          }
        }
        if (newUrls.length > 0) {
          setFormData((prev: any) => ({
            ...prev,
            images: [...(prev.images || []).filter(Boolean), ...newUrls],
          }));
        }
      }
    } catch (err: any) {
      Alert.alert('Upload Error', err.response?.data?.detail || err.message || 'Failed to upload photo');
    } finally {
      setUploadingImage(false);
    }
  };

  const takePhotoWithCamera = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Required', 'Camera access is needed to capture photos.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setUploadingImage(true);
        const asset = result.assets[0];
        const fileData = {
          uri: asset.uri,
          name: asset.fileName || `camera_${Date.now()}.jpg`,
          type: asset.mimeType || 'image/jpeg',
        };
        const res = await filesAPI.upload(fileData);
        const uploadedUrl = res.data?.url || (res.data?.urls && res.data.urls[0]);
        if (uploadedUrl) {
          setFormData((prev: any) => ({
            ...prev,
            images: [...(prev.images || []).filter(Boolean), uploadedUrl],
          }));
        }
      }
    } catch (err: any) {
      Alert.alert('Camera Error', err.response?.data?.detail || err.message || 'Failed to capture photo');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddManualUrl = () => {
    if (!manualImageUrl.trim()) return;
    setFormData((prev: any) => ({
      ...prev,
      images: [...(prev.images || []).filter(Boolean), manualImageUrl.trim()],
    }));
    setManualImageUrl('');
    setShowUrlInput(false);
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setFormData((prev: any) => ({
      ...prev,
      images: (prev.images || []).filter((_: any, idx: number) => idx !== indexToRemove),
    }));
  };

  const handleSetCoverImage = (indexToCover: number) => {
    setFormData((prev: any) => {
      const imgs = [...(prev.images || [])];
      const [target] = imgs.splice(indexToCover, 1);
      return { ...prev, images: [target, ...imgs] };
    });
  };

  const handleAddRoom = () => {
    if (!newRoom.room_number || !newRoom.rent_amount) {
      Alert.alert('Incomplete Unit', 'Please provide unit number and rent amount.');
      return;
    }
    setFormData((prev: any) => ({
      ...prev,
      rooms: [
        ...prev.rooms,
        {
          room_id: `room_${Date.now()}`,
          room_number: newRoom.room_number,
          rent_amount: parseFloat(newRoom.rent_amount) || 0,
          deposit_amount: parseFloat(newRoom.deposit_amount) || 0,
          status: 'vacant',
        },
      ],
    }));
    setNewRoom({ room_number: '', rent_amount: '', deposit_amount: '' });
  };

  const handleRemoveRoom = (index: number) => {
    setFormData((prev: any) => ({
      ...prev,
      rooms: prev.rooms.filter((_: any, i: number) => i !== index),
    }));
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.location || !formData.price) {
      Alert.alert('Missing Fields', 'Please fill in Property Title, Location, and Base Rent / Rate (*)');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        price: parseFloat(formData.price) || 0,
        water_meter_rate: parseFloat(formData.water_meter_rate) || 0,
        images: (formData.images || []).filter((img: string) => img && img.trim().length > 0),
        agent_name: user?.name,
        agent_email: user?.email,
      };

      if (isEditing) {
        await propertiesAPI.update(id, payload);
        Alert.alert('Success', 'Property updated successfully!');
      } else {
        await propertiesAPI.create(payload);
        Alert.alert('Success', 'Property registered with all units & charges!');
      }
      router.back();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to save property');
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin && !isAgent) {
    return (
      <View className={`flex-1 items-center justify-center p-6 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
        <Text className={`font-bold text-center ${isDark ? 'text-white' : 'text-neutral-900'}`}>
          You do not have permission to manage properties.
        </Text>
      </View>
    );
  }

  if (fetchingProperty) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  return (
    <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
      {/* Header */}
      <View className={`flex-row items-center justify-between px-5 pt-12 pb-4 border-b ${
        isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
      }`}>
        <View className="flex-row items-center">
          <TouchableOpacity 
            onPress={() => router.back()} 
            className={`mr-3 w-10 h-10 rounded-full items-center justify-center border ${
              isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-neutral-100 border-neutral-200'
            }`}
          >
            <ArrowLeft size={20} color={isDark ? "#D0DDD5" : "#121614"} />
          </TouchableOpacity>
          <Text className={`text-xl font-black ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
            {isEditing ? 'Edit Property' : 'Add Property'}
          </Text>
        </View>
        <TouchableOpacity 
          onPress={handleSubmit} 
          disabled={loading}
          className="bg-[#1E3A2F] border border-[#2D5A47] px-4 py-2.5 rounded-xl flex-row items-center shadow-md active:scale-95"
        >
          {loading ? (
            <ActivityIndicator size="small" color="#F0F5F2" />
          ) : (
            <>
              <Save size={16} color="#F0F5F2" />
              <Text className="text-[#F0F5F2] font-bold ml-1.5 text-sm">Save</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 px-4 py-6" contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Section 1: Basic Information */}
        <View className={`border p-5 rounded-3xl mb-6 shadow-md ${
          isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
        }`}>
          <View className="flex-row items-center gap-2 mb-4">
            <Building2 size={20} color="#10B981" />
            <Text className={`text-lg font-black ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
              1. Basic Information
            </Text>
          </View>

          <View className="mb-4">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-[#D0DDD5]' : 'text-neutral-700'}`}>
              Property Title *
            </Text>
            <TextInput
              className={`border px-4 py-3 rounded-2xl font-medium ${
                isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
              placeholder="e.g. Pazuri Riverside Suite A"
              placeholderTextColor={isDark ? "#5C6B63" : "#94a3b8"}
              value={formData.title}
              onChangeText={(t) => setFormData((p: any) => ({ ...p, title: t }))}
            />
          </View>

          <View className="mb-4">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-[#D0DDD5]' : 'text-neutral-700'}`}>
              Title Deed / LR / Land Ref #
            </Text>
            <TextInput
              className={`border px-4 py-3 rounded-2xl font-medium ${
                isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
              placeholder="e.g. NAIROBI/BLOCK-82/104"
              placeholderTextColor={isDark ? "#5C6B63" : "#94a3b8"}
              value={formData.title_deed_number}
              onChangeText={(t) => setFormData((p: any) => ({ ...p, title_deed_number: t }))}
            />
          </View>

          <View className="mb-4">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-[#D0DDD5]' : 'text-neutral-700'}`}>
              Location / Address *
            </Text>
            <TextInput
              className={`border px-4 py-3 rounded-2xl font-medium ${
                isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
              placeholder="e.g. Kilimani, Argwings Kodhek Rd, Nairobi"
              placeholderTextColor={isDark ? "#5C6B63" : "#94a3b8"}
              value={formData.location}
              onChangeText={(t) => setFormData((p: any) => ({ ...p, location: t }))}
            />
          </View>

          <View className="mb-4">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-[#D0DDD5]' : 'text-neutral-700'}`}>
              Property Type
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2 py-1">
              {PROPERTY_TYPES.map((pt) => {
                const selected = formData.property_type === pt.id;
                return (
                  <TouchableOpacity
                    key={pt.id}
                    onPress={() => setFormData((p: any) => ({ ...p, property_type: pt.id }))}
                    className={`px-4 py-2.5 rounded-2xl border ${
                      selected 
                        ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                        : isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-neutral-100 border-neutral-300'
                    }`}
                  >
                    <Text className={`text-xs font-bold ${
                      selected ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-neutral-700'
                    }`}>
                      {pt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <View className="mb-4">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-[#D0DDD5]' : 'text-neutral-700'}`}>
              {formData.property_type === 'bnb' ? 'Nightly Rate (KES) *' : 'Monthly Rent / Base Price (KES) *'}
            </Text>
            <TextInput
              className={`border px-4 py-3 rounded-2xl font-black text-lg ${
                isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
              placeholder="e.g. 65000"
              placeholderTextColor={isDark ? "#5C6B63" : "#94a3b8"}
              keyboardType="numeric"
              value={formData.price}
              onChangeText={(t) => setFormData((p: any) => ({ ...p, price: t }))}
            />
          </View>

          <View className="mb-2">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-[#D0DDD5]' : 'text-neutral-700'}`}>
              Description
            </Text>
            <TextInput
              className={`border px-4 py-3 rounded-2xl min-h-[90px] ${
                isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
              placeholder="Provide a detailed summary of key features, security, etc."
              placeholderTextColor={isDark ? "#5C6B63" : "#94a3b8"}
              multiline
              textAlignVertical="top"
              value={formData.description}
              onChangeText={(t) => setFormData((p: any) => ({ ...p, description: t }))}
            />
          </View>
        </View>

        {/* Section 2: Property Photos & Showcase */}
        <View className={`border p-5 rounded-3xl mb-6 shadow-md ${
          isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
        }`}>
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <Camera size={20} color="#10B981" />
              <Text className={`text-lg font-black ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                2. Property Photos
              </Text>
            </View>
            <View className="bg-[#1E3A2F]/60 px-2.5 py-0.5 rounded-full border border-[#2D5A47]">
              <Text className="text-[#A3C9B6] font-bold text-xs">
                {(formData.images || []).length} Photos
              </Text>
            </View>
          </View>

          <Text className={`text-xs mb-3.5 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
            Upload high-quality images. The first image will be used as the cover photo for listings and client tours.
          </Text>

          {/* Action Buttons: Camera & Gallery */}
          <View className="flex-row gap-2.5 mb-4">
            <TouchableOpacity
              onPress={takePhotoWithCamera}
              disabled={uploadingImage}
              className={`flex-1 py-3 rounded-2xl border items-center justify-center flex-row gap-2 ${
                isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
              }`}
            >
              <Camera size={16} color="#10B981" />
              <Text className={`text-xs font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                Take Photo
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={pickImagesFromGallery}
              disabled={uploadingImage}
              className={`flex-1 py-3 rounded-2xl border items-center justify-center flex-row gap-2 ${
                isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
              }`}
            >
              <ImagePlus size={16} color="#10B981" />
              <Text className={`text-xs font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                From Gallery
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowUrlInput(!showUrlInput)}
              className={`px-3 py-3 rounded-2xl border items-center justify-center ${
                isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
              }`}
            >
              <Link size={16} color={isDark ? "#8C9B93" : "#637069"} />
            </TouchableOpacity>
          </View>

          {/* Uploading Spinner */}
          {uploadingImage && (
            <View className="flex-row items-center justify-center gap-2 py-3 mb-3 bg-[#10B981]/10 rounded-xl border border-[#10B981]/30">
              <ActivityIndicator size="small" color="#10B981" />
              <Text className="text-xs font-semibold text-[#10B981]">Uploading photo to Tenna Cloud...</Text>
            </View>
          )}

          {/* URL Input Box (Collapsible) */}
          {showUrlInput && (
            <View className={`p-3 rounded-2xl border mb-3 flex-row gap-2 items-center ${
              isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
            }`}>
              <TextInput
                className={`flex-1 text-xs ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}
                placeholder="Paste direct image link (https://...)"
                placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                value={manualImageUrl}
                onChangeText={setManualImageUrl}
              />
              <TouchableOpacity
                onPress={handleAddManualUrl}
                className="bg-[#1E3A2F] px-3 py-1.5 rounded-lg border border-[#2D5A47]"
              >
                <Text className="text-white text-xs font-bold">Add</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Image Thumbnails Gallery */}
          {(formData.images || []).length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row py-1">
              {formData.images.map((img: string, idx: number) => {
                const isCover = idx === 0;
                return (
                  <View 
                    key={`${img}-${idx}`} 
                    className={`mr-3 w-32 h-36 rounded-2xl overflow-hidden border relative ${
                      isCover ? 'border-[#10B981]' : isDark ? 'border-[#2A3530]' : 'border-[#D6DDD8]'
                    }`}
                  >
                    <Image 
                      source={{ uri: resolveImageUrl(img) }} 
                      className="w-full h-full" 
                      resizeMode="cover" 
                    />

                    {/* Cover badge */}
                    {isCover ? (
                      <View className="absolute top-1.5 left-1.5 bg-[#10B981] px-1.5 py-0.5 rounded-md flex-row items-center gap-1">
                        <Star size={9} color="#FFFFFF" fill="#FFFFFF" />
                        <Text className="text-white text-[9px] font-bold">Cover</Text>
                      </View>
                    ) : (
                      <TouchableOpacity 
                        onPress={() => handleSetCoverImage(idx)}
                        className="absolute top-1.5 left-1.5 bg-black/60 px-1.5 py-0.5 rounded-md"
                      >
                        <Text className="text-white text-[9px] font-medium">Set Cover</Text>
                      </TouchableOpacity>
                    )}

                    {/* Remove photo button */}
                    <TouchableOpacity
                      onPress={() => handleRemoveImage(idx)}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 items-center justify-center border border-white/20"
                    >
                      <X size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            <View className={`border border-dashed rounded-2xl p-6 items-center justify-center ${
              isDark ? 'border-[#2A3530] bg-[#181F1C]/40' : 'border-[#CBD5E1] bg-[#F7F9F7]'
            }`}>
              <Camera size={28} color={isDark ? "#5C6B63" : "#94A39B"} />
              <Text className={`text-xs mt-2 font-medium ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                No photos uploaded yet
              </Text>
              <Text className={`text-[10px] mt-0.5 ${isDark ? 'text-[#5C6B63]' : 'text-[#94A39B]'}`}>
                Tap Take Photo or Gallery above to add property images
              </Text>
            </View>
          )}
        </View>

        {/* Section 3: Features & Amenities */}
        <View className={`border p-5 rounded-3xl mb-6 shadow-md ${
          isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
        }`}>
          <View className="flex-row items-center gap-2 mb-4">
            <Sparkles size={20} color="#10B981" />
            <Text className={`text-lg font-black ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
              3. Amenities & Services
            </Text>
          </View>

          <View className="flex-row flex-wrap gap-2">
            {AMENITIES_LIST.map((am) => {
              const isChecked = formData.amenities?.includes(am.id);
              return (
                <TouchableOpacity
                  key={am.id}
                  onPress={() => toggleAmenity(am.id)}
                  className={`px-3.5 py-2.5 rounded-2xl flex-row items-center border ${
                    isChecked 
                      ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                      : isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-neutral-100 border-neutral-200'
                  }`}
                >
                  <View className={`w-4 h-4 rounded-md mr-2 items-center justify-center border ${
                    isChecked ? 'bg-[#10B981] border-[#10B981]' : 'border-neutral-400'
                  }`}>
                    {isChecked && <Check size={12} color="#fff" />}
                  </View>
                  <Text className={`text-xs font-bold ${
                    isChecked ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-neutral-700'
                  }`}>
                    {am.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Section 4: Units / Rooms Builder */}
        <View className={`border p-5 rounded-3xl mb-6 shadow-md ${
          isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
        }`}>
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2">
              <Layers size={20} color="#10B981" />
              <Text className={`text-lg font-black ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                4. Units / Rooms
              </Text>
            </View>
            <View className="bg-[#1E3A2F]/60 px-2.5 py-0.5 rounded-full border border-[#2D5A47]">
              <Text className="text-[#A3C9B6] font-bold text-xs">{formData.rooms?.length || 0} Units</Text>
            </View>
          </View>

          {/* Existing Units List */}
          {(Array.isArray(formData.rooms) ? formData.rooms : []).map((rm: any, idx: number) => (
            <View 
              key={idx} 
              className={`border rounded-2xl p-3.5 mb-2 flex-row items-center justify-between ${
                isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-neutral-50 border-neutral-200'
              }`}
            >
              <View>
                <Text className={`font-bold text-base ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                  Unit {rm.room_number}
                </Text>
                <Text className="text-[#10B981] text-xs font-bold">
                  KES {Number(rm.rent_amount).toLocaleString()} / mo
                </Text>
              </View>
              <TouchableOpacity onPress={() => handleRemoveRoom(idx)} className="p-2 bg-red-500/15 rounded-xl border border-red-500/20">
                <Trash2 size={16} color="#ef4444" />
              </TouchableOpacity>
            </View>
          ))}

          {/* Add New Unit Mini-Form */}
          <View className={`border p-4 rounded-2xl mt-3 ${
            isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-neutral-50 border-neutral-200'
          }`}>
            <Text className={`font-bold text-xs mb-3 ${isDark ? 'text-[#D0DDD5]' : 'text-neutral-800'}`}>
              Add Room / Unit
            </Text>
            <View className="flex-row gap-2 mb-3">
              <TextInput
                className={`flex-1 border px-3 py-2.5 rounded-xl text-xs font-medium ${
                  isDark ? 'bg-[#141A17] border-[#2A3530] text-[#F0F5F2]' : 'bg-white border-neutral-300 text-neutral-900'
                }`}
                placeholder="Unit # (e.g. 101)"
                placeholderTextColor={isDark ? "#5C6B63" : "#94a3b8"}
                value={newRoom.room_number}
                onChangeText={(v) => setNewRoom((r) => ({ ...r, room_number: v }))}
              />
              <TextInput
                className={`flex-1 border px-3 py-2.5 rounded-xl text-xs font-medium ${
                  isDark ? 'bg-[#141A17] border-[#2A3530] text-[#F0F5F2]' : 'bg-white border-neutral-300 text-neutral-900'
                }`}
                placeholder="Rent (KES)"
                placeholderTextColor={isDark ? "#5C6B63" : "#94a3b8"}
                keyboardType="numeric"
                value={newRoom.rent_amount}
                onChangeText={(v) => setNewRoom((r) => ({ ...r, rent_amount: v }))}
              />
            </View>
            <TouchableOpacity 
              onPress={handleAddRoom}
              className="bg-[#1E3A2F] border border-[#2D5A47] py-2.5 rounded-xl items-center justify-center flex-row shadow-sm"
            >
              <Plus size={16} color="#F0F5F2" />
              <Text className="text-[#F0F5F2] font-bold text-xs ml-1">Add Unit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Big Bottom Action Button */}
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={loading}
          className="w-full bg-[#1E3A2F] border border-[#2D5A47] py-4 rounded-3xl items-center justify-center shadow-xl active:scale-95 mb-8"
        >
          {loading ? (
            <ActivityIndicator color="#F0F5F2" />
          ) : (
            <Text className="text-[#F0F5F2] font-black text-lg">
              {isEditing ? 'Update Property Record' : 'Register Property to Tenna'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
