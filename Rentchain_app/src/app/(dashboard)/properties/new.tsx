import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { propertiesAPI } from '../../../services/api';
import { 
  ArrowLeft, 
  Save, 
  Building2, 
  Plus, 
  Trash2, 
  Check, 
  Sparkles,
  CreditCard,
  Layers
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

  const [formData, setFormData] = useState<any>({
    title: '',
    title_deed_number: '',
    location: '',
    property_type: 'residential',
    listing_type: 'rent',
    price: '',
    description: '',
    amenities: [] as string[],
    images: [''] as string[],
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
        images: property.images?.length ? property.images : [''],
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
        images: formData.images.filter((img: string) => img.trim().length > 0),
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
      <View className={`flex-1 items-center justify-center p-6 ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
        <Text className={`font-bold text-center ${isDark ? 'text-white' : 'text-neutral-900'}`}>
          You do not have permission to manage properties.
        </Text>
      </View>
    );
  }

  if (fetchingProperty) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  return (
    <View className={`flex-1 ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
      {/* Header */}
      <View className={`flex-row items-center justify-between px-5 pt-12 pb-4 border-b ${
        isDark ? 'bg-neutral-900 border-white/10' : 'bg-white border-neutral-200'
      }`}>
        <View className="flex-row items-center">
          <TouchableOpacity 
            onPress={() => router.back()} 
            className={`mr-3 w-10 h-10 rounded-full items-center justify-center border ${
              isDark ? 'bg-white/10 border-white/10' : 'bg-neutral-100 border-neutral-200'
            }`}
          >
            <ArrowLeft size={20} color={isDark ? "#fff" : "#121614"} />
          </TouchableOpacity>
          <Text className={`text-xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            {isEditing ? 'Edit Property' : 'Add Property'}
          </Text>
        </View>
        <TouchableOpacity 
          onPress={handleSubmit} 
          disabled={loading}
          className="bg-emerald-600 px-4 py-2.5 rounded-xl flex-row items-center shadow-md active:scale-95 border border-emerald-500/30"
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Save size={16} color="#fff" />
              <Text className="text-white font-bold ml-1.5 text-sm">Save</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 px-4 py-6" contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Section 1: Basic Information */}
        <View className={`border p-5 rounded-3xl mb-6 shadow-md ${
          isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
        }`}>
          <View className="flex-row items-center gap-2 mb-4">
            <Building2 size={20} color="#10B981" />
            <Text className={`text-lg font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
              1. Basic Information
            </Text>
          </View>

          <View className="mb-4">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
              Property Title *
            </Text>
            <TextInput
              className={`border px-4 py-3 rounded-2xl font-medium ${
                isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
              placeholder="e.g. Pazuri Riverside Suite A"
              placeholderTextColor={isDark ? "#ffffff40" : "#94a3b8"}
              value={formData.title}
              onChangeText={(t) => setFormData((p: any) => ({ ...p, title: t }))}
            />
          </View>

          <View className="mb-4">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
              Title Deed / LR / Land Ref #
            </Text>
            <TextInput
              className={`border px-4 py-3 rounded-2xl font-medium ${
                isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
              placeholder="e.g. NAIROBI/BLOCK-82/104"
              placeholderTextColor={isDark ? "#ffffff40" : "#94a3b8"}
              value={formData.title_deed_number}
              onChangeText={(t) => setFormData((p: any) => ({ ...p, title_deed_number: t }))}
            />
          </View>

          <View className="mb-4">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
              Location / Address *
            </Text>
            <TextInput
              className={`border px-4 py-3 rounded-2xl font-medium ${
                isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
              placeholder="e.g. Kilimani, Argwings Kodhek Rd, Nairobi"
              placeholderTextColor={isDark ? "#ffffff40" : "#94a3b8"}
              value={formData.location}
              onChangeText={(t) => setFormData((p: any) => ({ ...p, location: t }))}
            />
          </View>

          <View className="mb-4">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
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
                        ? 'bg-emerald-600 border-emerald-400' 
                        : isDark ? 'bg-white/10 border-white/20' : 'bg-neutral-100 border-neutral-300'
                    }`}
                  >
                    <Text className={`text-xs font-bold ${
                      selected ? 'text-white' : isDark ? 'text-white/70' : 'text-neutral-700'
                    }`}>
                      {pt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <View className="mb-4">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
              {formData.property_type === 'bnb' ? 'Nightly Rate (KES) *' : 'Monthly Rent / Base Price (KES) *'}
            </Text>
            <TextInput
              className={`border px-4 py-3 rounded-2xl font-black text-lg ${
                isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
              placeholder="e.g. 65000"
              placeholderTextColor={isDark ? "#ffffff40" : "#94a3b8"}
              keyboardType="numeric"
              value={formData.price}
              onChangeText={(t) => setFormData((p: any) => ({ ...p, price: t }))}
            />
          </View>

          <View className="mb-2">
            <Text className={`text-xs font-bold mb-1.5 ${isDark ? 'text-white/70' : 'text-neutral-700'}`}>
              Description
            </Text>
            <TextInput
              className={`border px-4 py-3 rounded-2xl min-h-[90px] ${
                isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
              placeholder="Provide a detailed summary of key features, security, etc."
              placeholderTextColor={isDark ? "#ffffff40" : "#94a3b8"}
              multiline
              textAlignVertical="top"
              value={formData.description}
              onChangeText={(t) => setFormData((p: any) => ({ ...p, description: t }))}
            />
          </View>
        </View>

        {/* Section 2: Features & Amenities */}
        <View className={`border p-5 rounded-3xl mb-6 shadow-md ${
          isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
        }`}>
          <View className="flex-row items-center gap-2 mb-4">
            <Sparkles size={20} color="#10B981" />
            <Text className={`text-lg font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
              2. Amenities & Services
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
                      ? 'bg-emerald-600/20 border-emerald-500' 
                      : isDark ? 'bg-white/5 border-white/10' : 'bg-neutral-100 border-neutral-200'
                  }`}
                >
                  <View className={`w-4 h-4 rounded-md mr-2 items-center justify-center border ${
                    isChecked ? 'bg-emerald-500 border-emerald-400' : 'border-neutral-400'
                  }`}>
                    {isChecked && <Check size={12} color="#fff" />}
                  </View>
                  <Text className={`text-xs font-bold ${
                    isChecked ? 'text-emerald-500' : isDark ? 'text-white/70' : 'text-neutral-700'
                  }`}>
                    {am.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Section 3: Units / Rooms Builder */}
        <View className={`border p-5 rounded-3xl mb-6 shadow-md ${
          isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
        }`}>
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2">
              <Layers size={20} color="#10B981" />
              <Text className={`text-lg font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                3. Units / Rooms
              </Text>
            </View>
            <View className="bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
              <Text className="text-emerald-500 font-bold text-xs">{formData.rooms?.length || 0} Units</Text>
            </View>
          </View>

          {/* Existing Units List */}
          {formData.rooms?.map((rm: any, idx: number) => (
            <View 
              key={idx} 
              className={`border rounded-2xl p-3.5 mb-2 flex-row items-center justify-between ${
                isDark ? 'bg-white/5 border-white/10' : 'bg-neutral-50 border-neutral-200'
              }`}
            >
              <View>
                <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  Unit {rm.room_number}
                </Text>
                <Text className="text-emerald-500 text-xs font-bold">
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
            isDark ? 'bg-white/5 border-white/10' : 'bg-neutral-50 border-neutral-200'
          }`}>
            <Text className={`font-bold text-xs mb-3 ${isDark ? 'text-white/80' : 'text-neutral-800'}`}>
              Add Room / Unit
            </Text>
            <View className="flex-row gap-2 mb-3">
              <TextInput
                className={`flex-1 border px-3 py-2.5 rounded-xl text-xs font-medium ${
                  isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-white border-neutral-300 text-neutral-900'
                }`}
                placeholder="Unit # (e.g. 101)"
                placeholderTextColor={isDark ? "#ffffff40" : "#94a3b8"}
                value={newRoom.room_number}
                onChangeText={(v) => setNewRoom((r) => ({ ...r, room_number: v }))}
              />
              <TextInput
                className={`flex-1 border px-3 py-2.5 rounded-xl text-xs font-medium ${
                  isDark ? 'bg-white/10 border-white/20 text-white' : 'bg-white border-neutral-300 text-neutral-900'
                }`}
                placeholder="Rent (KES)"
                placeholderTextColor={isDark ? "#ffffff40" : "#94a3b8"}
                keyboardType="numeric"
                value={newRoom.rent_amount}
                onChangeText={(v) => setNewRoom((r) => ({ ...r, rent_amount: v }))}
              />
            </View>
            <TouchableOpacity 
              onPress={handleAddRoom}
              className="bg-emerald-600 py-2.5 rounded-xl items-center justify-center flex-row shadow-sm"
            >
              <Plus size={16} color="#fff" />
              <Text className="text-white font-bold text-xs ml-1">Add Unit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Big Bottom Action Button */}
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={loading}
          className="w-full bg-emerald-600 py-4 rounded-3xl items-center justify-center shadow-xl active:scale-95 mb-8"
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-black text-lg">
              {isEditing ? 'Update Property Record' : 'Register Property to RentChain'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
