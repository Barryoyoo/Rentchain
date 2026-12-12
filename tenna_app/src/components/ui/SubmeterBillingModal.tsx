import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Drop, Lightning, Calculator, CheckCircle } from 'phosphor-react-native';
import { SecurityService } from '@/services/security';

export function SubmeterBillingModal({
  visible,
  onClose,
  unitNumber = '2B',
  tenantName = 'Kevin Omondi',
}: {
  visible: boolean;
  onClose: () => void;
  unitNumber?: string;
  tenantName?: string;
}) {
  const [waterPrev, setWaterPrev] = useState('142.5');
  const [waterCurrent, setWaterCurrent] = useState('151.0');
  const [waterRate, setWaterRate] = useState('160'); // KES per unit

  const [elecPrev, setElecPrev] = useState('2410');
  const [elecCurrent, setElecCurrent] = useState('2530');
  const [elecRate, setElecRate] = useState('29'); // KES per kWh

  const [submitting, setSubmitting] = useState(false);

  const calculations = useMemo(() => {
    const wConsumed = Math.max(0, Number(waterCurrent) - Number(waterPrev));
    const wTotal = wConsumed * Number(waterRate);

    const eConsumed = Math.max(0, Number(elecCurrent) - Number(elecPrev));
    const eTotal = eConsumed * Number(elecRate);

    const grandTotal = wTotal + eTotal;

    return {
      wConsumed: wConsumed.toFixed(1),
      wTotal: Math.round(wTotal),
      eConsumed: eConsumed.toFixed(0),
      eTotal: Math.round(eTotal),
      grandTotal: Math.round(grandTotal),
    };
  }, [waterPrev, waterCurrent, waterRate, elecPrev, elecCurrent, elecRate]);

  const handlePostBill = async () => {
    setSubmitting(true);
    await SecurityService.triggerHaptic('medium');

    setTimeout(() => {
      setSubmitting(false);
      Alert.alert(
        'Submeter Bill Generated',
        `KES ${calculations.grandTotal.toLocaleString()} has been appended to ${tenantName}'s monthly M-Pesa rent invoice.`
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
                <Calculator size={20} weight="duotone" color="#A3C9B6" />
              </View>
              <View>
                <Text className="text-white font-bold text-base">Submeter Utility Calculator</Text>
                <Text className="text-[#8C9B93] text-xs">Unit {unitNumber} &bull; {tenantName}</Text>
              </View>
            </View>

            <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full bg-white/10 items-center justify-center">
              <X size={16} color="#fff" />
            </TouchableOpacity>
          </View>

          <ScrollView className="p-5">
            {/* Water Submeter */}
            <View className="p-4 rounded-2xl bg-[#1A231E] border border-[#2A3830] mb-4">
              <View className="flex-row items-center gap-2 mb-3">
                <Drop size={18} weight="fill" color="#64B5F6" />
                <Text className="text-white font-bold text-sm">Water Submeter (Units / m³)</Text>
              </View>

              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Text className="text-[#8C9B93] text-[10px] uppercase font-bold mb-1">Previous Meter</Text>
                  <TextInput
                    value={waterPrev}
                    onChangeText={setWaterPrev}
                    keyboardType="numeric"
                    className="h-11 bg-[#121614] rounded-xl px-3 text-xs text-white font-mono border border-[#2A3830]"
                  />
                </View>

                <View className="flex-1">
                  <Text className="text-[#A3C9B6] text-[10px] uppercase font-bold mb-1">Current Meter</Text>
                  <TextInput
                    value={waterCurrent}
                    onChangeText={setWaterCurrent}
                    keyboardType="numeric"
                    className="h-11 bg-[#121614] rounded-xl px-3 text-xs text-white font-mono border border-[#2D5A47]"
                  />
                </View>
              </View>

              <View className="flex-row justify-between items-center mt-3 pt-2 border-t border-[#23332B]">
                <Text className="text-[#8C9B93] text-xs">Consumed: {calculations.wConsumed} m³</Text>
                <Text className="text-white font-mono font-bold text-xs">KES {calculations.wTotal.toLocaleString()}</Text>
              </View>
            </View>

            {/* Electricity Submeter */}
            <View className="p-4 rounded-2xl bg-[#1A231E] border border-[#2A3830] mb-5">
              <View className="flex-row items-center gap-2 mb-3">
                <Lightning size={18} weight="fill" color="#FFB74D" />
                <Text className="text-white font-bold text-sm">Electricity Submeter (kWh)</Text>
              </View>

              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Text className="text-[#8C9B93] text-[10px] uppercase font-bold mb-1">Previous Meter</Text>
                  <TextInput
                    value={elecPrev}
                    onChangeText={setElecPrev}
                    keyboardType="numeric"
                    className="h-11 bg-[#121614] rounded-xl px-3 text-xs text-white font-mono border border-[#2A3830]"
                  />
                </View>

                <View className="flex-1">
                  <Text className="text-[#A3C9B6] text-[10px] uppercase font-bold mb-1">Current Meter</Text>
                  <TextInput
                    value={elecCurrent}
                    onChangeText={setElecCurrent}
                    keyboardType="numeric"
                    className="h-11 bg-[#121614] rounded-xl px-3 text-xs text-white font-mono border border-[#2D5A47]"
                  />
                </View>
              </View>

              <View className="flex-row justify-between items-center mt-3 pt-2 border-t border-[#23332B]">
                <Text className="text-[#8C9B93] text-xs">Consumed: {calculations.eConsumed} kWh</Text>
                <Text className="text-white font-mono font-bold text-xs">KES {calculations.eTotal.toLocaleString()}</Text>
              </View>
            </View>

            {/* Total Summary */}
            <View className="p-4 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] mb-6 flex-row justify-between items-center">
              <View>
                <Text className="text-[#A3C9B6] text-[10px] uppercase font-bold tracking-wider">Total Utilities to Bill</Text>
                <Text className="text-white text-xs mt-0.5">Water + Electricity Combined</Text>
              </View>
              <Text className="text-white font-black font-mono text-xl">KES {calculations.grandTotal.toLocaleString()}</Text>
            </View>

            {/* Action */}
            <TouchableOpacity
              onPress={handlePostBill}
              disabled={submitting}
              className="w-full h-14 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] items-center justify-center mb-8 active:scale-95 shadow-lg"
            >
              <Text className="text-[#F0F5F2] font-black text-sm">APPEND TO TENANT'S INVOICE</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
