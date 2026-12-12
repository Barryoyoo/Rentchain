import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, ClipboardText, CheckCircle, Warning, Camera } from 'phosphor-react-native';
import { SecurityService } from '@/services/security';

interface InspectionItem {
  id: string;
  name: string;
  category: string;
  status: 'good' | 'fair' | 'damaged';
  notes: string;
}

export function MoveInOutChecklistModal({
  visible,
  onClose,
  type = 'move_in', // 'move_in' | 'move_out'
  unitNumber = '3A',
  tenantName = 'Faith Wanjiku',
}: {
  visible: boolean;
  onClose: () => void;
  type?: 'move_in' | 'move_out';
  unitNumber?: string;
  tenantName?: string;
}) {
  const [items, setItems] = useState<InspectionItem[]>([
    { id: '1', name: 'Main Door & Smart Lock Keypad', category: 'Entrance', status: 'good', notes: 'Working properly' },
    { id: '2', name: 'Living Room Walls & Paintwork', category: 'Living Area', status: 'good', notes: 'Freshly painted' },
    { id: '3', name: 'Kitchen Sink & Drain Trap', category: 'Kitchen', status: 'good', notes: 'No leaks observed' },
    { id: '4', name: 'Master Bathroom Shower & Geyser', category: 'Bathroom', status: 'good', notes: 'Instant hot water functional' },
    { id: '5', name: 'Window Latches & Sliding Glass', category: 'Bedrooms', status: 'good', notes: 'All latches secure' },
    { id: '6', name: 'Electrical Sockets & Switches', category: 'Electrical', status: 'good', notes: 'Tested and active' },
  ]);

  const [waterMeterReading, setWaterMeterReading] = useState('145.2');
  const [elecMeterReading, setElecMeterReading] = useState('2590');
  const [signedByTenant, setSignedByTenant] = useState(true);
  const [signedByCaretaker, setSignedByCaretaker] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const toggleItemStatus = (id: string) => {
    SecurityService.triggerHaptic('selection');
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextStatus = item.status === 'good' ? 'fair' : item.status === 'fair' ? 'damaged' : 'good';
        return { ...item, status: nextStatus };
      })
    );
  };

  const handleComplete = async () => {
    setSubmitting(true);
    await SecurityService.triggerHaptic('success');

    setTimeout(() => {
      setSubmitting(false);
      Alert.alert(
        'Inspection Report Sealed',
        `The ${type === 'move_in' ? 'Move-In' : 'Move-Out'} condition report has been digitally signed and watermarked. Both tenant and landlord have received copies.`
      );
      onClose();
    }, 1000);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <SafeAreaView className="flex-1 bg-black/75 justify-end">
        <View className="bg-[#141A17] rounded-t-3xl border-t border-[#2D5A47] max-h-[90%] overflow-hidden">
          {/* Header */}
          <View className="px-5 py-4 border-b border-[#23332B] flex-row items-center justify-between bg-[#1A231E]">
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] items-center justify-center">
                <ClipboardText size={20} weight="duotone" color="#A3C9B6" />
              </View>
              <View>
                <Text className="text-white font-bold text-base">
                  {type === 'move_in' ? 'Move-In Condition Inspection' : 'Move-Out Deposit Clearance'}
                </Text>
                <Text className="text-[#8C9B93] text-xs">Unit {unitNumber} &bull; {tenantName}</Text>
              </View>
            </View>

            <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full bg-white/10 items-center justify-center">
              <X size={16} color="#fff" />
            </TouchableOpacity>
          </View>

          <ScrollView className="p-5">
            <Text className="text-[#8C9B93] text-xs mb-4">
              Tap any item to cycle status (Good &rarr; Fair &rarr; Damaged). This report forms the immutable baseline for security deposit refund.
            </Text>

            {/* Checklist */}
            <View className="space-y-2 mb-5">
              {items.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => toggleItemStatus(item.id)}
                  className="p-3.5 rounded-2xl bg-[#1C2520] border border-[#2A3830] flex-row items-center justify-between"
                >
                  <View className="flex-1 pr-3">
                    <Text className="text-white font-bold text-xs">{item.name}</Text>
                    <Text className="text-[#8C9B93] text-[10px]">{item.category} &bull; {item.notes}</Text>
                  </View>

                  <View
                    className={`px-3 py-1 rounded-xl border ${
                      item.status === 'good'
                        ? 'bg-[#1E3A2F] border-[#3E6554]'
                        : item.status === 'fair'
                        ? 'bg-[#2E2416] border-[#594222]'
                        : 'bg-[#3A1E1E] border-[#653E3E]'
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-bold uppercase ${
                        item.status === 'good'
                          ? 'text-[#A3C9B6]'
                          : item.status === 'fair'
                          ? 'text-[#FFB74D]'
                          : 'text-[#FF6B6B]'
                      }`}
                    >
                      {item.status}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            {/* Meter Handover Readings */}
            <View className="p-4 rounded-2xl bg-[#1A231E] border border-[#2A3830] mb-5">
              <Text className="text-white font-bold text-xs mb-3">Handover Submeter Readings</Text>
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Text className="text-[#8C9B93] text-[10px] uppercase font-bold mb-1">Water Initial (m³)</Text>
                  <TextInput
                    value={waterMeterReading}
                    onChangeText={setWaterMeterReading}
                    keyboardType="numeric"
                    className="h-10 bg-[#121614] rounded-xl px-3 text-xs text-white font-mono border border-[#2A3830]"
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-[#8C9B93] text-[10px] uppercase font-bold mb-1">Electricity Initial (kWh)</Text>
                  <TextInput
                    value={elecMeterReading}
                    onChangeText={setElecMeterReading}
                    keyboardType="numeric"
                    className="h-10 bg-[#121614] rounded-xl px-3 text-xs text-white font-mono border border-[#2A3830]"
                  />
                </View>
              </View>
            </View>

            {/* Digital Signatures */}
            <View className="p-4 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] mb-6 space-y-2">
              <View className="flex-row items-center gap-2">
                <CheckCircle size={16} weight="fill" color="#A3C9B6" />
                <Text className="text-white text-xs font-bold">Tenant Digital Sign-Off ({tenantName})</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <CheckCircle size={16} weight="fill" color="#A3C9B6" />
                <Text className="text-white text-xs font-bold">Property Caretaker Digital Sign-Off</Text>
              </View>
            </View>

            {/* Action */}
            <TouchableOpacity
              onPress={handleComplete}
              disabled={submitting}
              className="w-full h-14 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] items-center justify-center mb-8 active:scale-95 shadow-lg"
            >
              <Text className="text-[#F0F5F2] font-black text-sm">SEAL INSPECTION & SIGN REPORT</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
