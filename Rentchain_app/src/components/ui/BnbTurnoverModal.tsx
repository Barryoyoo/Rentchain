import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, Alert, TextInput } from 'react-native';
import { Sparkles, CheckCircle2, X, ShieldCheck, ClipboardCheck } from 'lucide-react-native';
import { SecurityService } from '@/services/security';

export function BnbTurnoverModal({
  visible,
  onClose,
  propertyTitle = 'Luxury Safari BnB Suite',
  onComplete,
}: {
  visible: boolean;
  onClose: () => void;
  propertyTitle?: string;
  onComplete?: () => void;
}) {
  const [housekeeper, setHousekeeper] = useState('');
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    linens: true,
    towels: true,
    sanitized: true,
    trash: true,
    lock: true,
  });

  const toggle = (k: string) => {
    SecurityService.triggerHaptic('selection');
    setChecklist((p) => ({ ...p, [k]: !p[k] }));
  };

  const handleFinish = () => {
    SecurityService.triggerHaptic('success');
    Alert.alert('Turnover Complete', 'Unit marked clean and ready for guest check-in.');
    if (onComplete) onComplete();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/80 justify-end">
        <View className="bg-[#141A17] border-t border-[#222E27] rounded-t-3xl p-6 max-h-[85%]">
          {/* Header */}
          <View className="flex-row justify-between items-center pb-4 border-b border-[#222E27]">
            <View className="flex-row items-center gap-2.5">
              <View className="w-8 h-8 rounded-xl bg-[#1E3A2F] items-center justify-center">
                <ClipboardCheck size={16} color="#A3C9B6" />
              </View>
              <View>
                <Text className="text-sm font-bold text-[#F0F5F2]">Housekeeping Turnover</Text>
                <Text className="text-[11px] text-[#A3C9B6]" numberOfLines={1}>{propertyTitle}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} className="p-2 rounded-xl bg-[#1E2722]">
              <X size={16} color="#8C9B93" />
            </TouchableOpacity>
          </View>

          <ScrollView className="py-4 space-y-3">
            <View className="space-y-1">
              <Text className="text-[10px] font-bold text-[#8C9B93] uppercase">Cleaner / Housekeeper Name</Text>
              <TextInput
                value={housekeeper}
                onChangeText={setHousekeeper}
                placeholder="e.g. Mary Wanjiku"
                placeholderTextColor="#5C6B63"
                className="w-full h-11 px-3.5 rounded-xl border border-[#222E27] bg-[#18211C] text-[#F0F5F2] text-xs"
              />
            </View>

            <View className="space-y-2 pt-2">
              <Text className="text-[10px] font-bold text-[#8C9B93] uppercase">Inspection Checklist</Text>

              {[
                { id: 'linens', label: 'Fresh linens fitted & ironed' },
                { id: 'towels', label: 'Bath towels & toiletries restocked' },
                { id: 'sanitized', label: 'Cooktop & surfaces sanitized' },
                { id: 'trash', label: 'Trash emptied & fresh liners' },
                { id: 'lock', label: 'Smart keypad lock tested' },
              ].map((item) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => toggle(item.id)}
                  className={`p-3 rounded-xl border flex-row justify-between items-center ${
                    checklist[item.id]
                      ? 'bg-[#1E3A2F]/30 border-[#2D5A47]'
                      : 'bg-[#18211C] border-[#222E27]'
                  }`}
                >
                  <Text className="text-xs text-[#F0F5F2] font-medium">{item.label}</Text>
                  <CheckCircle2
                    size={16}
                    color={checklist[item.id] ? '#A3C9B6' : '#5C6B63'}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <TouchableOpacity
            onPress={handleFinish}
            className="w-full py-3.5 rounded-2xl bg-[#1E3A2F] items-center mt-2 flex-row justify-center gap-1.5"
          >
            <ShieldCheck size={16} color="#F0F5F2" />
            <Text className="text-xs font-bold text-[#F0F5F2]">Sign Off Turnover (Ready for Guest)</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
