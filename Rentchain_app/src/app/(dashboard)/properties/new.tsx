import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { propertiesAPI } from '../../../services/api';
import { ArrowLeft, Save } from 'lucide-react-native';

export default function PropertyFormScreen() {
  const { id } = useLocalSearchParams();
  const { isAdmin, isAgent, user } = useAuth();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [fetchingProperty, setFetchingProperty] = useState(isEditing);
  const [formData, setFormData] = useState({
    title: '',
    location: '',
    property_type: 'residential',
    description: '',
    price: '',
    listing_type: 'rent',
  });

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
        location: property.location || '',
        property_type: property.property_type || 'residential',
        description: property.description || '',
        price: property.price?.toString() || '',
        listing_type: property.listing_type || 'rent',
      });
    } catch (err) {
      Alert.alert('Error', 'Failed to load property');
      router.back();
    } finally {
      setFetchingProperty(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.location || !formData.price) {
      Alert.alert('Error', 'Please fill in all required fields (*)');
      return;
    }

    setLoading(true);
    try {
      const data = {
        ...formData,
        price: parseFloat(formData.price),
        agent_name: user?.name,
        agent_email: user?.email,
      };

      if (isEditing) {
        await propertiesAPI.update(id, data);
        Alert.alert('Success', 'Property updated successfully');
      } else {
        await propertiesAPI.create(data);
        Alert.alert('Success', 'Property created successfully');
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
      <View className="flex-1 bg-black items-center justify-center">
        <Text className="text-white">You don't have permission to access this page.</Text>
      </View>
    );
  }

  if (fetchingProperty) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black">
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 pt-6 pb-4 bg-white/5 border-b border-white/10">
        <View className="flex-row items-center">
          <TouchableOpacity onPress={() => router.back()} className="mr-4">
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-white">
            {isEditing ? 'Edit Property' : 'Add Property'}
          </Text>
        </View>
        <TouchableOpacity 
          onPress={handleSubmit} 
          disabled={loading}
          className="bg-[#10b981] px-4 py-2 rounded-xl flex-row items-center opacity-90"
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Save size={16} color="#fff" />
              <Text className="text-white font-bold ml-2">Save</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 px-4 py-6" contentContainerStyle={{ paddingBottom: 100 }}>
        
        <View className="bg-white/5 border border-white/10 p-4 rounded-2xl mb-6">
          <Text className="text-lg font-bold text-white mb-4">Basic Information</Text>

          <View className="mb-4">
            <Text className="text-white/60 text-sm mb-1">Property Title *</Text>
            <TextInput
              className="bg-white/10 border border-white/20 text-white p-3 rounded-xl"
              placeholder="e.g., Modern 3BR Apartment"
              placeholderTextColor="#ffffff50"
              value={formData.title}
              onChangeText={(t) => setFormData(p => ({ ...p, title: t }))}
            />
          </View>

          <View className="mb-4">
            <Text className="text-white/60 text-sm mb-1">Location *</Text>
            <TextInput
              className="bg-white/10 border border-white/20 text-white p-3 rounded-xl"
              placeholder="e.g., Kilimani, Nairobi"
              placeholderTextColor="#ffffff50"
              value={formData.location}
              onChangeText={(t) => setFormData(p => ({ ...p, location: t }))}
            />
          </View>

          <View className="mb-4">
            <Text className="text-white/60 text-sm mb-1">Monthly Rent (KES) *</Text>
            <TextInput
              className="bg-white/10 border border-white/20 text-white p-3 rounded-xl"
              placeholder="e.g., 85000"
              placeholderTextColor="#ffffff50"
              keyboardType="numeric"
              value={formData.price}
              onChangeText={(t) => setFormData(p => ({ ...p, price: t }))}
            />
          </View>

          <View className="mb-4">
            <Text className="text-white/60 text-sm mb-1">Description</Text>
            <TextInput
              className="bg-white/10 border border-white/20 text-white p-3 rounded-xl min-h-[100px]"
              placeholder="Describe the property..."
              placeholderTextColor="#ffffff50"
              multiline
              textAlignVertical="top"
              value={formData.description}
              onChangeText={(t) => setFormData(p => ({ ...p, description: t }))}
            />
          </View>
        </View>

      </ScrollView>
    </View>
  );
}
