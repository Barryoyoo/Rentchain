import React from 'react';
import { View, Text } from 'react-native';
import { ShieldCheck, Certificate, WarningOctagon, SealCheck } from 'phosphor-react-native';

export function LandRegistryShieldBadge({
  lrNumber = 'NAIROBI/BLOCK 118/420',
  ownerVerified = true,
}: {
  lrNumber?: string;
  ownerVerified?: boolean;
}) {
  return (
    <View className="rounded-2xl border border-[#2D5A47] bg-[#141A17] p-4 shadow-xl mb-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <View className="w-10 h-10 rounded-xl bg-[#1E3A2F] border border-[#3E6554] items-center justify-center">
            <Certificate size={20} weight="duotone" color="#A3C9B6" />
          </View>
          <View>
            <View className="flex-row items-center gap-1.5">
              <Text className="text-[10px] font-bold uppercase tracking-wider text-[#A3C9B6]">
                MINISTRY OF LANDS KENYA
              </Text>
              <View className="px-1.5 py-0.5 rounded bg-emerald-500/20">
                <Text className="text-emerald-400 text-[8px] font-bold font-mono">VERIFIED</Text>
              </View>
            </View>
            <Text className="text-xs font-mono font-bold text-white mt-0.5">
              LR #{lrNumber}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1">
          <ShieldCheck size={14} weight="fill" color="#A3C9B6" />
          <Text className="text-[10px] text-[#8C9B93]">Owner Verified</Text>
        </View>
      </View>

      <View className="mt-3 pt-2.5 border-t border-[#23332B] flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5 flex-1 pr-2">
          <WarningOctagon size={13} color="#FFB74D" weight="fill" />
          <Text className="text-[10px] text-[#8C9B93]">
            Anti-Subletting Shield: Direct landlord lease
          </Text>
        </View>
        <Text className="text-[9px] font-mono text-[#A3C9B6] uppercase">Escrow Protected</Text>
      </View>
    </View>
  );
}

export function ScamPreventionBanner() {
  return (
    <View className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex-row items-start gap-2.5 mb-4">
      <View className="p-1.5 rounded-xl bg-amber-500/20 mt-0.5">
        <ShieldCheck size={16} weight="fill" color="#FFB74D" />
      </View>
      <View className="flex-1">
        <View className="flex-row items-center justify-between">
          <Text className="font-bold text-amber-300 uppercase tracking-wider text-[10px]">
            RentChain Anti-Fraud Shield
          </Text>
          <View className="px-1.5 py-0.5 rounded bg-amber-500/20">
            <Text className="text-[9px] text-amber-300 font-bold">100% Free Viewings</Text>
          </View>
        </View>
        <Text className="mt-1 text-amber-100/85 text-[10px] leading-relaxed">
          Never pay viewing fees or deposit cash to personal M-Pesa lines. Complete all payments via RentChain Official Paybill with cryptographic receipt verification.
        </Text>
      </View>
    </View>
  );
}
