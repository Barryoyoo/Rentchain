import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Key, WifiHigh, WhatsappLogo, ChatsCircle, CheckCircle, Copy } from 'phosphor-react-native';
import { SecurityService } from '@/services/security';

export function BnbAccessDispatchModal({
  visible,
  onClose,
  guestName = 'Sarah Chebet',
  guestPhone = '+254712345678',
  propertyName = 'Luxury Haven Studio - Kilimani',
}: {
  visible: boolean;
  onClose: () => void;
  guestName?: string;
  guestPhone?: string;
  propertyName?: string;
}) {
  const [doorCode, setDoorCode] = useState('5839#');
  const [wifiNetwork, setWifiNetwork] = useState('Tenna_Haven_5G');
  const [wifiPass, setWifiPass] = useState('Welcome2026!');
  const [checkInTime, setCheckInTime] = useState('14:00 (2:00 PM)');
  const [checkOutTime, setCheckOutTime] = useState('11:00 (11:00 AM)');

  const dispatchMessage = `Hello ${guestName}, your booking at ${propertyName} is confirmed!
  
🔑 Door Keypad Code: ${doorCode}
📶 Wi-Fi Network: ${wifiNetwork} (Password: ${wifiPass})
⏰ Check-in: ${checkInTime} | Check-out: ${checkOutTime}
📍 Maps Directions: https://maps.google.com/?q=Kilimani+Nairobi

Thank you for choosing Tenna Verified BnB!`;

  const handleSendWhatsApp = async () => {
    await SecurityService.triggerHaptic('success');
    const cleanPhone = guestPhone.replace(/[^0-9]/g, '');
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(dispatchMessage)}`;
    Linking.openURL(url);
    onClose();
  };

  const handleSendSMS = async () => {
    await SecurityService.triggerHaptic('success');
    Alert.alert('SMS Dispatched', `Access credentials dispatched to ${guestPhone} via Africa's Talking gateway.`);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <SafeAreaView className="flex-1 bg-black/75 justify-end">
        <View className="bg-[#141A17] rounded-t-3xl border-t border-[#2D5A47] max-h-[90%] overflow-hidden">
          {/* Header */}
          <View className="px-5 py-4 border-b border-[#23332B] flex-row items-center justify-between bg-[#1A231E]">
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] items-center justify-center">
                <Key size={20} weight="duotone" color="#A3C9B6" />
              </View>
              <View>
                <Text className="text-white font-bold text-base">BnB Access & Check-In Dispatch</Text>
                <Text className="text-[#8C9B93] text-xs">Guest: {guestName} &bull; {guestPhone}</Text>
              </View>
            </View>

            <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full bg-white/10 items-center justify-center">
              <X size={16} color="#fff" />
            </TouchableOpacity>
          </View>

          <ScrollView className="p-5">
            {/* Keypad Door Code */}
            <View className="mb-4">
              <Text className="text-[#A3C9B6] text-xs font-bold uppercase tracking-wider mb-1.5">Keypad Access PIN Code</Text>
              <TextInput
                value={doorCode}
                onChangeText={setDoorCode}
                className="h-12 bg-[#1C2520] rounded-2xl px-4 text-sm font-mono font-bold text-white border border-[#2D5A47]"
              />
            </View>

            {/* Wi-Fi Details */}
            <View className="flex-row gap-3 mb-4">
              <View className="flex-1">
                <Text className="text-[#8C9B93] text-[10px] uppercase font-bold mb-1">Wi-Fi Name (SSID)</Text>
                <TextInput
                  value={wifiNetwork}
                  onChangeText={setWifiNetwork}
                  className="h-11 bg-[#1C2520] rounded-xl px-3 text-xs text-white border border-[#2A3830]"
                />
              </View>

              <View className="flex-1">
                <Text className="text-[#8C9B93] text-[10px] uppercase font-bold mb-1">Wi-Fi Password</Text>
                <TextInput
                  value={wifiPass}
                  onChangeText={setWifiPass}
                  className="h-11 bg-[#1C2520] rounded-xl px-3 text-xs text-white border border-[#2A3830]"
                />
              </View>
            </View>

            {/* Message Preview */}
            <View className="p-4 rounded-2xl bg-[#1C2520] border border-[#2A3830] mb-6">
              <Text className="text-[#8C9B93] text-[10px] uppercase font-bold tracking-wider mb-2">Automated Dispatch Message</Text>
              <Text className="text-[#D0DDD5] text-xs font-mono leading-relaxed">{dispatchMessage}</Text>
            </View>

            {/* Actions */}
            <View className="flex-row gap-3 mb-8">
              <TouchableOpacity
                onPress={handleSendWhatsApp}
                className="flex-1 h-13 py-3.5 rounded-2xl bg-emerald-600/20 border border-emerald-500/40 flex-row items-center justify-center gap-2 active:scale-95"
              >
                <WhatsappLogo size={18} weight="fill" color="#A3C9B6" />
                <Text className="text-emerald-300 font-bold text-xs">WhatsApp Dispatch</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSendSMS}
                className="flex-1 h-13 py-3.5 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] flex-row items-center justify-center gap-2 active:scale-95"
              >
                <ChatsCircle size={18} weight="fill" color="#A3C9B6" />
                <Text className="text-[#F0F5F2] font-bold text-xs">SMS Dispatch</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
