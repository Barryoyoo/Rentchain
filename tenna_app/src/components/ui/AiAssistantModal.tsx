import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, PaperPlaneTilt, Sparkle, User } from 'phosphor-react-native';
import { ChatbotMessageSkeleton } from './SkeletonSuite';
import { SecurityService } from '@/services/security';
import { api } from '@/services/client';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

const SUGGESTIONS = [
  'Find 2 Bedroom apartments in Kilimani under 50K',
  'How do I book a verified short-stay BnB?',
  'How do M-Pesa automated receipts work?',
  'What is the tenant deposit protection guarantee?',
];

export function AiAssistantModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'ai',
      text: 'Hello! I am your Tenna Smart Assistant. How can I help you find properties, verify leases, or manage bookings today?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    await SecurityService.triggerHaptic('light');

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/chatbot/ask', { question: query }, { timeout: 12000 });
      const aiReply = res.data?.answer || res.data?.response || 'I am here to assist with verified homes, digital leases, and M-Pesa billing on Tenna.';

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: aiReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
      await SecurityService.triggerHaptic('success');
    } catch {
      const fallbackMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: 'Tenna listings undergo Title Deed verification before listing. You can explore available houses or book BnBs directly via instant M-Pesa payments.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-black/70">
        <SafeAreaView className="flex-1 bg-[#121614] rounded-t-3xl overflow-hidden mt-12 border-t border-[#2D5A47]">
          {/* Header */}
          <View className="px-5 py-4 border-b border-[#23332B] flex-row items-center justify-between bg-[#18211C]">
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] items-center justify-center overflow-hidden p-1.5">
                <Image
                  source={require('@/assets/images/logo.png')}
                  className="w-full h-full"
                  resizeMode="contain"
                />
              </View>
              <View>
                <Text className="text-white font-bold text-base">Tenna AI Assistant</Text>
                <Text className="text-[#8C9B93] text-xs">Instant answers on properties & tenancies</Text>
              </View>
            </View>

            <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full bg-white/10 items-center justify-center">
              <X size={16} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Messages */}
          <ScrollView
            ref={scrollViewRef}
            className="flex-1 p-4"
            contentContainerStyle={{ paddingBottom: 20 }}
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          >
            {messages.map((m) => {
              const isUser = m.sender === 'user';
              return (
                <View key={m.id} className={`mb-3 flex-row gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {!isUser && (
                    <View className="w-7 h-7 rounded-xl bg-[#1E3A2F] border border-[#2D5A47] items-center justify-center mt-1 overflow-hidden p-1">
                      <Image
                        source={require('@/assets/images/logo.png')}
                        className="w-full h-full"
                        resizeMode="contain"
                      />
                    </View>
                  )}
                  <View
                    className={`max-w-[80%] p-3.5 rounded-2xl ${
                      isUser
                        ? 'bg-[#1E3A2F] border border-[#2D5A47] rounded-tr-none'
                        : 'bg-[#1C2520] border border-[#2A3830] rounded-tl-none'
                    }`}
                  >
                    <Text className="text-white text-xs leading-relaxed">{m.text}</Text>
                    <Text className="text-[#8C9B93] text-[9px] mt-1 text-right">{m.timestamp}</Text>
                  </View>
                </View>
              );
            })}

            {loading && (
              <ChatbotMessageSkeleton />
            )}

            {/* Suggestion Chips */}
            {messages.length <= 2 && (
              <View className="mt-4">
                <Text className="text-[#8C9B93] text-[10px] uppercase font-bold tracking-wider mb-2">Suggested Inquiries</Text>
                {SUGGESTIONS.map((s, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => sendMessage(s)}
                    className="p-2.5 mb-1.5 rounded-xl bg-[#1C2520] border border-[#2A3830] active:bg-[#23332B]"
                  >
                    <Text className="text-[#A3C9B6] text-xs font-medium">{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </ScrollView>

          {/* Input Bar */}
          <View className="p-3 border-t border-[#23332B] bg-[#18211C] flex-row items-center gap-2">
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask anything about properties, leases, or M-Pesa..."
              placeholderTextColor="#687870"
              className="flex-1 h-12 bg-[#121614] rounded-2xl px-4 text-xs text-white border border-[#2A3830]"
              onSubmitEditing={() => sendMessage()}
            />
            <TouchableOpacity
              onPress={() => sendMessage()}
              disabled={loading || !input.trim()}
              className="w-12 h-12 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] items-center justify-center active:scale-95 disabled:opacity-40"
            >
              <PaperPlaneTilt size={18} weight="fill" color="#A3C9B6" />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
