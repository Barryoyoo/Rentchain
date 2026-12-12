import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { X, Camera, Image as ImageIcon, Wrench, CheckCircle, Trash } from 'phosphor-react-native';
import { SecurityService } from '@/services/security';

const CATEGORIES = [
  { id: 'plumbing', label: 'Plumbing' },
  { id: 'electrical', label: 'Electrical' },
  { id: 'structural', label: 'Doors / Windows' },
  { id: 'appliance', label: 'Water Heater / Appliance' },
  { id: 'locksmith', label: 'Lock & Security' },
];

const PRIORITIES = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'urgent', label: 'Emergency' },
];

export function MaintenanceReporterModal({
  visible,
  onClose,
  unitId,
}: {
  visible: boolean;
  onClose: () => void;
  unitId?: string;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('plumbing');
  const [priority, setPriority] = useState('medium');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera access is required to take photos of maintenance issues.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      await SecurityService.triggerHaptic('selection');
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      await SecurityService.triggerHaptic('selection');
    }
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Required Fields', 'Please provide an issue title and description.');
      return;
    }

    setSubmitting(true);
    await SecurityService.triggerHaptic('medium');

    setTimeout(() => {
      setSubmitting(false);
      Alert.alert('Ticket Submitted', 'Your property manager and caretaker have been notified via SMS & in-app dispatch.');
      setTitle('');
      setDescription('');
      setImageUri(null);
      onClose();
    }, 1000);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <SafeAreaView className="flex-1 bg-black/70 justify-end">
        <View className="bg-[#141A17] rounded-t-3xl border-t border-[#2D5A47] max-h-[90%] overflow-hidden">
          {/* Header */}
          <View className="px-5 py-4 border-b border-[#23332B] flex-row items-center justify-between bg-[#1A231E]">
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] items-center justify-center">
                <Wrench size={20} weight="duotone" color="#A3C9B6" />
              </View>
              <View>
                <Text className="text-white font-bold text-base">Report Maintenance Issue</Text>
                <Text className="text-[#8C9B93] text-xs">Attach photo proof & dispatch to caretaker</Text>
              </View>
            </View>

            <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full bg-white/10 items-center justify-center">
              <X size={16} color="#fff" />
            </TouchableOpacity>
          </View>

          <ScrollView className="p-5 space-y-4">
            {/* Title */}
            <View className="mb-4">
              <Text className="text-[#A3C9B6] text-xs font-bold uppercase tracking-wider mb-1.5">Issue Title *</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Master bathroom tap leaking"
                placeholderTextColor="#687870"
                className="h-12 bg-[#1C2520] rounded-2xl px-4 text-xs text-white border border-[#2A3830]"
              />
            </View>

            {/* Category */}
            <View className="mb-4">
              <Text className="text-[#A3C9B6] text-xs font-bold uppercase tracking-wider mb-2">Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2">
                {CATEGORIES.map((c) => {
                  const isSelected = category === c.id;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      onPress={() => {
                        setCategory(c.id);
                        SecurityService.triggerHaptic('selection');
                      }}
                      className={`px-3.5 py-2 mr-2 rounded-xl border ${
                        isSelected ? 'bg-[#1E3A2F] border-[#A3C9B6]' : 'bg-[#1C2520] border-[#2A3830]'
                      }`}
                    >
                      <Text className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-[#8C9B93]'}`}>
                        {c.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Urgency */}
            <View className="mb-4">
              <Text className="text-[#A3C9B6] text-xs font-bold uppercase tracking-wider mb-2">Urgency Level</Text>
              <View className="flex-row gap-2">
                {PRIORITIES.map((p) => {
                  const isSelected = priority === p.id;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => {
                        setPriority(p.id);
                        SecurityService.triggerHaptic('selection');
                      }}
                      className={`flex-1 py-2 rounded-xl border items-center justify-center ${
                        isSelected ? 'bg-[#1E3A2F] border-[#A3C9B6]' : 'bg-[#1C2520] border-[#2A3830]'
                      }`}
                    >
                      <Text className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-[#8C9B93]'}`}>
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Description */}
            <View className="mb-4">
              <Text className="text-[#A3C9B6] text-xs font-bold uppercase tracking-wider mb-1.5">Description *</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Describe when the issue started and exact location..."
                placeholderTextColor="#687870"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                className="h-24 bg-[#1C2520] rounded-2xl p-4 text-xs text-white border border-[#2A3830]"
              />
            </View>

            {/* Camera / Photo Attachment */}
            <View className="mb-6">
              <Text className="text-[#A3C9B6] text-xs font-bold uppercase tracking-wider mb-2">Attach Photo Proof</Text>
              {imageUri ? (
                <View className="relative h-44 w-full rounded-2xl overflow-hidden border border-[#2D5A47]">
                  <Image source={{ uri: imageUri }} className="w-full h-full object-cover" />
                  <TouchableOpacity
                    onPress={() => setImageUri(null)}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 items-center justify-center"
                  >
                    <Trash size={16} color="#FF6B6B" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View className="flex-row gap-3">
                  <TouchableOpacity
                    onPress={takePhoto}
                    className="flex-1 p-4 rounded-2xl bg-[#1C2520] border border-[#2A3830] items-center justify-center active:bg-[#23332B]"
                  >
                    <Camera size={24} color="#A3C9B6" />
                    <Text className="text-white text-xs font-bold mt-1.5">Take Photo</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={pickImage}
                    className="flex-1 p-4 rounded-2xl bg-[#1C2520] border border-[#2A3830] items-center justify-center active:bg-[#23332B]"
                  >
                    <ImageIcon size={24} color="#A3C9B6" />
                    <Text className="text-white text-xs font-bold mt-1.5">Choose Gallery</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={submitting}
              className="w-full h-14 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] items-center justify-center mb-8 active:scale-95 shadow-lg"
            >
              {submitting ? (
                <ActivityIndicator color="#A3C9B6" />
              ) : (
                <Text className="text-[#F0F5F2] font-black text-sm">SUBMIT SERVICE TICKET</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
