import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, QrCode, ShieldCheck, ShareNetwork, Clock, MapPin } from 'phosphor-react-native';
import { SecurityService } from '@/services/security';

export function ViewingGatePassModal({
  visible,
  onClose,
  visitorName = 'Brian Kiprono',
  propertyName = 'Greenwood Heights - Apt 4B',
  scheduledTime = 'Today, 2:30 PM',
  passId = 'RC-PASS-8842',
}: {
  visible: boolean;
  onClose: () => void;
  visitorName?: string;
  propertyName?: string;
  scheduledTime?: string;
  passId?: string;
}) {
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=https://tenna.co.ke/verify/pass/${passId}`;

  const handleShare = async () => {
    await SecurityService.triggerHaptic('selection');
    Share.share({
      message: `Tenna Gate Pass for ${visitorName} at ${propertyName}. Valid for: ${scheduledTime}. Verified Digital Entry.`,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <SafeAreaView className="flex-1 bg-black/75 justify-center p-4">
        <View className="bg-[#141A17] rounded-3xl border border-[#2D5A47] overflow-hidden max-w-sm mx-auto w-full shadow-2xl">
          {/* Header */}
          <View className="px-5 py-4 border-b border-[#23332B] flex-row items-center justify-between bg-[#1A231E]">
            <View className="flex-row items-center gap-2">
              <ShieldCheck size={20} weight="fill" color="#A3C9B6" />
              <Text className="text-white font-bold text-sm">Verified Viewing Gate Pass</Text>
            </View>
            <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full bg-white/10 items-center justify-center">
              <X size={16} color="#fff" />
            </TouchableOpacity>
          </View>

          <View className="p-6 items-center">
            {/* QR Code Container */}
            <View className="p-3 bg-white rounded-3xl shadow-lg mb-5 border-2 border-[#1E3A2F]">
              <Image source={{ uri: qrUrl }} className="w-48 h-48" resizeMode="contain" />
            </View>

            <Text className="text-white font-bold text-base text-center mb-1">{visitorName}</Text>
            <Text className="text-[#A3C9B6] text-xs font-semibold uppercase tracking-wider">Verified Digital Entry</Text>

            <View className="w-full mt-4 p-3 rounded-2xl bg-[#1C2520] border border-[#2A3830] space-y-1.5">
              <View className="flex-row items-center gap-1.5">
                <MapPin size={14} color="#A3C9B6" />
                <Text className="text-white text-xs font-medium truncate flex-1">{propertyName}</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <Clock size={14} color="#A3C9B6" />
                <Text className="text-[#8C9B93] text-xs font-medium">{scheduledTime}</Text>
              </View>
            </View>

            <Text className="text-[#8C9B93] text-[10px] text-center mt-3">
              Present this digital pass at the security gate for verified fast-track entry.
            </Text>

            {/* Share / Done Actions */}
            <View className="flex-row gap-3 w-full mt-5">
              <TouchableOpacity
                onPress={handleShare}
                className="flex-1 h-12 rounded-xl bg-[#1C2520] border border-[#2A3830] flex-row items-center justify-center gap-2 active:scale-95"
              >
                <ShareNetwork size={16} color="#A3C9B6" />
                <Text className="text-white text-xs font-bold">Share Pass</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onClose}
                className="flex-1 h-12 rounded-xl bg-[#1E3A2F] border border-[#2D5A47] items-center justify-center active:scale-95"
              >
                <Text className="text-white text-xs font-bold">Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
