import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, TextInput, Alert, ScrollView } from 'react-native';
import { ShieldCheck, Lock, Key, X, CheckCircle } from 'lucide-react-native';
import { MobileE2EE, E2EEPackage } from '@/services/e2ee';
import { SecurityService } from '@/services/security';

export function MobileE2EEBadge({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E3A2F]/30 border border-[#2D5A47] self-start"
    >
      <Lock size={12} color="#A3C9B6" />
      <Text className="text-[10px] font-bold text-[#A3C9B6]">E2EE Encrypted</Text>
    </TouchableOpacity>
  );
}

export function MobileE2EEShieldModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [testText, setTestText] = useState('Rent agreement signed on mobile (ID: 34567890)');
  const [encrypted, setEncrypted] = useState<E2EEPackage | null>(null);
  const [decrypted, setDecrypted] = useState<string | null>(null);

  const handleEncrypt = async () => {
    try {
      SecurityService.triggerHaptic('light');
      const pkg = await MobileE2EE.encrypt(testText);
      setEncrypted(pkg);
      setDecrypted(null);
      Alert.alert('Encrypted', 'Payload ciphered locally using hardware Keychain key.');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleDecrypt = async () => {
    if (!encrypted) return;
    try {
      SecurityService.triggerHaptic('success');
      const plain = await MobileE2EE.decrypt(encrypted);
      setDecrypted(typeof plain === 'string' ? plain : JSON.stringify(plain));
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/80 justify-end">
        <View className="bg-[#141A17] border-t border-[#222E27] rounded-t-3xl p-6 max-h-[85%]">
          {/* Header */}
          <View className="flex-row justify-between items-center pb-4 border-b border-[#222E27]">
            <View className="flex-row items-center gap-2.5">
              <View className="w-8 h-8 rounded-xl bg-[#1E3A2F] items-center justify-center">
                <Lock size={16} color="#A3C9B6" />
              </View>
              <View>
                <Text className="text-sm font-bold text-[#F0F5F2]">End-to-End Encryption (E2EE)</Text>
                <Text className="text-[11px] text-[#A3C9B6]">Hardware Keychain & Zero-Knowledge</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} className="p-2 rounded-xl bg-[#1E2722]">
              <X size={16} color="#8C9B93" />
            </TouchableOpacity>
          </View>

          <ScrollView className="py-4 space-y-4">
            {/* Info Card */}
            <View className="p-3.5 rounded-2xl bg-[#18211C] border border-[#222E27] flex-row gap-2.5">
              <ShieldCheck size={18} color="#A3C9B6" className="mt-0.5" />
              <Text className="flex-1 text-xs text-[#D0DDD5] leading-relaxed">
                Lease contracts, tenant identity uploads, and messages are encrypted on your device with hardware-backed keys.
              </Text>
            </View>

            {/* Test Input */}
            <View className="space-y-1.5">
              <Text className="text-[11px] font-bold text-[#8C9B93] uppercase">Test Data</Text>
              <TextInput
                value={testText}
                onChangeText={setTestText}
                className="w-full h-11 px-3.5 rounded-xl border border-[#222E27] bg-[#18211C] text-[#F0F5F2] text-xs"
              />
            </View>

            <View className="flex-row gap-2.5">
              <TouchableOpacity
                onPress={handleEncrypt}
                className="flex-1 py-3 rounded-xl bg-[#1E3A2F] border border-[#2D5A47] items-center flex-row justify-center gap-1.5"
              >
                <Lock size={14} color="#F0F5F2" />
                <Text className="text-xs font-bold text-[#F0F5F2]">Encrypt</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleDecrypt}
                disabled={!encrypted}
                className={`flex-1 py-3 rounded-xl bg-[#18211C] border border-[#222E27] items-center flex-row justify-center gap-1.5 ${
                  !encrypted ? 'opacity-40' : ''
                }`}
              >
                <Key size={14} color="#A3C9B6" />
                <Text className="text-xs font-bold text-[#A3C9B6]">Decrypt</Text>
              </TouchableOpacity>
            </View>

            {encrypted && (
              <View className="space-y-1">
                <Text className="text-[10px] font-bold text-[#8C9B93] uppercase">Ciphertext</Text>
                <Text className="p-3 rounded-xl bg-[#0E1210] text-[#A3C9B6] font-mono text-[10px]">
                  {encrypted.ciphertext.slice(0, 80)}...
                </Text>
              </View>
            )}

            {decrypted && (
              <View className="p-3 rounded-xl bg-[#1E3A2F]/20 border border-[#2D5A47]">
                <Text className="text-[10px] font-bold text-[#A3C9B6] uppercase">Decrypted Text</Text>
                <Text className="text-xs font-bold text-[#F0F5F2] mt-0.5">{decrypted}</Text>
              </View>
            )}
          </ScrollView>

          <TouchableOpacity
            onPress={onClose}
            className="w-full py-3.5 rounded-2xl bg-[#1E3A2F] items-center mt-2"
          >
            <Text className="text-xs font-bold text-[#F0F5F2]">Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
