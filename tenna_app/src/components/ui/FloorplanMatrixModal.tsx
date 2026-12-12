import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Buildings, CheckCircle, Clock, Key, Sparkle } from 'phosphor-react-native';
import { SecurityService } from '@/services/security';

interface Unit {
  id: string;
  number: string;
  floor: number;
  type: string;
  price: number;
  status: 'vacant' | 'occupied' | 'bnb_reserved';
  tenantName?: string;
}

const SAMPLE_UNITS: Unit[] = [
  { id: '101', number: '101', floor: 1, type: '1 Bedroom', price: 35000, status: 'occupied', tenantName: 'David K.' },
  { id: '102', number: '102', floor: 1, type: '2 Bedroom', price: 50000, status: 'vacant' },
  { id: '103', number: '103', floor: 1, type: 'Studio', price: 25000, status: 'bnb_reserved', tenantName: 'Airbnb Guest (3 Nts)' },
  { id: '104', number: '104', floor: 1, type: '1 Bedroom', price: 35000, status: 'occupied', tenantName: 'Sarah M.' },
  { id: '201', number: '201', floor: 2, type: '2 Bedroom', price: 55000, status: 'occupied', tenantName: 'Kevin O.' },
  { id: '202', number: '202', floor: 2, type: '2 Bedroom', price: 55000, status: 'vacant' },
  { id: '203', number: '203', floor: 2, type: '3 Bedroom', price: 75000, status: 'occupied', tenantName: 'Grace W.' },
  { id: '204', number: '204', floor: 2, type: '1 Bedroom', price: 38000, status: 'bnb_reserved', tenantName: 'Booking.com Guest' },
  { id: '301', number: '301', floor: 3, type: 'Penthouse', price: 120000, status: 'vacant' },
  { id: '302', number: '302', floor: 3, type: 'Penthouse', price: 120000, status: 'occupied', tenantName: 'Ambassador H.' },
];

export function FloorplanMatrixModal({
  visible,
  onClose,
  propertyName = 'Greenwood Heights',
}: {
  visible: boolean;
  onClose: () => void;
  propertyName?: string;
}) {
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);

  const floors = [3, 2, 1];

  const getStatusColor = (status: Unit['status']) => {
    switch (status) {
      case 'vacant':
        return { bg: 'bg-[#1E3A2F]', border: 'border-[#3E6554]', text: 'text-[#A3C9B6]', label: 'Vacant / Ready' };
      case 'occupied':
        return { bg: 'bg-[#16252E]', border: 'border-[#224559]', text: 'text-[#64B5F6]', label: 'Occupied' };
      case 'bnb_reserved':
        return { bg: 'bg-[#2E2416]', border: 'border-[#594222]', text: 'text-[#FFB74D]', label: 'BnB Reserved' };
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <SafeAreaView className="flex-1 bg-black/75 justify-end">
        <View className="bg-[#141A17] rounded-t-3xl border-t border-[#2D5A47] max-h-[90%] overflow-hidden">
          {/* Header */}
          <View className="px-5 py-4 border-b border-[#23332B] flex-row items-center justify-between bg-[#1A231E]">
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] items-center justify-center">
                <Buildings size={20} weight="duotone" color="#A3C9B6" />
              </View>
              <View>
                <Text className="text-white font-bold text-base">Interactive Floorplan Matrix</Text>
                <Text className="text-[#8C9B93] text-xs">{propertyName} • Live Unit Occupancy</Text>
              </View>
            </View>

            <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full bg-white/10 items-center justify-center">
              <X size={16} color="#fff" />
            </TouchableOpacity>
          </View>

          <ScrollView className="p-5">
            {/* Status Legend */}
            <View className="flex-row justify-around p-3 bg-[#1A231E] rounded-2xl border border-[#2A3830] mb-5">
              <View className="flex-row items-center gap-1.5">
                <View className="w-3 h-3 rounded-full bg-[#1E3A2F] border border-[#3E6554]" />
                <Text className="text-[#A3C9B6] text-[10px] font-bold">Vacant (3)</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <View className="w-3 h-3 rounded-full bg-[#16252E] border border-[#224559]" />
                <Text className="text-[#64B5F6] text-[10px] font-bold">Occupied (5)</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <View className="w-3 h-3 rounded-full bg-[#2E2416] border border-[#594222]" />
                <Text className="text-[#FFB74D] text-[10px] font-bold">BnB Stays (2)</Text>
              </View>
            </View>

            {/* Floors and Units Grid */}
            {floors.map((floorNum) => {
              const floorUnits = SAMPLE_UNITS.filter((u) => u.floor === floorNum);
              return (
                <View key={floorNum} className="mb-5">
                  <Text className="text-[#8C9B93] text-xs font-bold uppercase tracking-wider mb-2">
                    Floor {floorNum} {floorNum === 3 ? '(Penthouse Level)' : ''}
                  </Text>
                  <View className="flex-row flex-wrap gap-2.5">
                    {floorUnits.map((unit) => {
                      const style = getStatusColor(unit.status);
                      const isSelected = selectedUnit?.id === unit.id;

                      return (
                        <TouchableOpacity
                          key={unit.id}
                          onPress={() => {
                            setSelectedUnit(unit);
                            SecurityService.triggerHaptic('selection');
                          }}
                          className={`w-[48%] p-3.5 rounded-2xl border ${style.bg} ${style.border} ${
                            isSelected ? 'border-2 border-white' : ''
                          }`}
                        >
                          <View className="flex-row justify-between items-center mb-1">
                            <Text className="text-white font-bold text-sm">Unit {unit.number}</Text>
                            <Text className={`text-[10px] font-bold uppercase ${style.text}`}>
                              {unit.status === 'vacant' ? 'VACANT' : unit.status === 'occupied' ? 'OCCUPIED' : 'BNB'}
                            </Text>
                          </View>
                          <Text className="text-[#8C9B93] text-xs">{unit.type}</Text>
                          <Text className="text-white font-mono font-bold text-xs mt-1">
                            KES {unit.price.toLocaleString()}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            })}

            {/* Selected Unit Details Panel */}
            {selectedUnit && (
              <View className="mt-2 p-4 bg-[#1A231E] rounded-2xl border border-[#2D5A47] mb-8">
                <Text className="text-white font-bold text-sm mb-1">Unit {selectedUnit.number} Details</Text>
                <Text className="text-[#8C9B93] text-xs mb-2">
                  Layout: {selectedUnit.type} &bull; Monthly Rate: KES {selectedUnit.price.toLocaleString()}
                </Text>
                {selectedUnit.tenantName && (
                  <Text className="text-[#A3C9B6] text-xs font-bold mb-3">
                    Assigned: {selectedUnit.tenantName}
                  </Text>
                )}
                <View className="flex-row gap-2">
                  {selectedUnit.status === 'vacant' ? (
                    <TouchableOpacity
                      onPress={() => {
                        SecurityService.triggerHaptic('success');
                        alert(`Opening booking & lease workflow for Unit ${selectedUnit.number}`);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-[#1E3A2F] items-center justify-center border border-[#3E6554]"
                    >
                      <Text className="text-white text-xs font-bold">Create Tenancy Agreement</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      onPress={() => {
                        SecurityService.triggerHaptic('light');
                        alert(`Viewing tenancy ledger for Unit ${selectedUnit.number}`);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-[#1C2520] items-center justify-center border border-[#2A3830]"
                    >
                      <Text className="text-white text-xs font-bold">View Ledger & Submeters</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
