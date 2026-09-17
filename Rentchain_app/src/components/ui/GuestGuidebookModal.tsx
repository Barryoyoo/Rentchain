import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, Alert, Image } from 'react-native';
import { Wifi, Key, X, MapPin, Check, Copy, ShieldCheck, Flame, Tv } from 'lucide-react-native';
import { SecurityService } from '@/services/security';

export function GuestGuidebookModal({
  visible,
  onClose,
  propertyTitle = 'Luxury Safari BnB Suite',
  wifiSsid = 'RentChain_Guest_5G',
  wifiPass = 'SafariStay2026!',
  doorPin = '4829',
}: {
  visible: boolean;
  onClose: () => void;
  propertyTitle?: string;
  wifiSsid?: string;
  wifiPass?: string;
  doorPin?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copyWifi = () => {
    SecurityService.triggerHaptic('light');
    setCopied(true);
    Alert.alert('Copied', `Wi-Fi password "${wifiPass}" copied.`);
    setTimeout(() => setCopied(false), 2000);
  };

  const wifiQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    `WIFI:T:WPA;S:${wifiSsid};P:${wifiPass};;`
  )}`;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/80 justify-end">
        <View className="bg-[#141A17] border-t border-[#222E27] rounded-t-3xl p-6 max-h-[88%]">
          {/* Header */}
          <View className="flex-row justify-between items-center pb-4 border-b border-[#222E27]">
            <View className="flex-row items-center gap-2.5">
              <View className="w-8 h-8 rounded-xl bg-[#1E3A2F] items-center justify-center">
                <Key size={16} color="#A3C9B6" />
              </View>
              <View>
                <Text className="text-sm font-bold text-[#F0F5F2]">Digital Guest Guidebook</Text>
                <Text className="text-[11px] text-[#A3C9B6] max-w-[240px]" numberOfLines={1}>{propertyTitle}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} className="p-2 rounded-xl bg-[#1E2722]">
              <X size={16} color="#8C9B93" />
            </TouchableOpacity>
          </View>

          <ScrollView className="py-4 space-y-4">
            {/* Wi-Fi QR Card */}
            <View className="p-4 rounded-2xl bg-[#18211C] border border-[#222E27] items-center space-y-2">
              <View className="flex-row items-center gap-1.5">
                <Wifi size={16} color="#A3C9B6" />
                <Text className="text-xs font-bold text-[#F0F5F2]">High-Speed Guest Wi-Fi</Text>
              </View>

              <Image source={{ uri: wifiQrUrl }} className="w-28 h-28 rounded-xl bg-white p-1 my-1" />

              <Text className="text-[11px] text-[#8C9B93]">Network: <Text className="text-[#F0F5F2] font-bold">{wifiSsid}</Text></Text>
              <TouchableOpacity onPress={copyWifi} className="flex-row items-center gap-1 bg-[#1E2722] px-3 py-1.5 rounded-lg border border-[#222E27]">
                <Text className="text-[11px] font-mono text-[#A3C9B6]">{wifiPass}</Text>
                <Copy size={12} color="#A3C9B6" />
              </TouchableOpacity>
            </View>

            {/* Smart Door Code */}
            <View className="p-4 rounded-2xl bg-[#18211C] border border-[#222E27] space-y-2">
              <View className="flex-row justify-between items-center">
                <Text className="text-[10px] font-bold text-[#8C9B93] uppercase">Smart Keypad Door PIN</Text>
                <Text className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">Active</Text>
              </View>
              <View className="p-3 rounded-xl bg-[#0E1210] border border-[#222E27] items-center">
                <Text className="text-2xl font-mono font-black text-[#A3C9B6]">#{doorPin}*</Text>
              </View>
              <Text className="text-[10px] text-[#8C9B93] text-center">Type code followed by # on the front door smart lock</Text>
            </View>

            {/* House Rules & Appliances */}
            <View className="p-4 rounded-2xl bg-[#18211C] border border-[#222E27] space-y-2">
              <Text className="text-[11px] font-bold text-[#F0F5F2] uppercase">Quick House Rules</Text>
              <Text className="text-[11px] text-[#8C9B93]">• Quiet hours: 10:00 PM – 7:00 AM</Text>
              <Text className="text-[11px] text-[#8C9B93]">• Geyser: Turn on 20 min before shower</Text>
              <Text className="text-[11px] text-[#8C9B93]">• Check-out: 10:00 AM sharp</Text>
            </View>
          </ScrollView>

          <TouchableOpacity
            onPress={onClose}
            className="w-full py-3.5 rounded-2xl bg-[#1E3A2F] items-center mt-2"
          >
            <Text className="text-xs font-bold text-[#F0F5F2]">Close Guidebook</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
