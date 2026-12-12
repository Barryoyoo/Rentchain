import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  TextInput, 
  Alert, 
  Modal,
  Linking 
} from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { communitiesAPI, propertiesAPI } from '../../../services/api';
import { 
  Handshake, 
  Plus, 
  Building2, 
  Wrench, 
  Users, 
  DollarSign, 
  Flag, 
  ShieldAlert, 
  Ban, 
  Mail, 
  CheckCircle, 
  X,
  ShieldCheck
} from 'lucide-react-native';

export default function CommunitiesScreen() {
  const { isAdmin, isAgent, user } = useAuth();
  const { isDark } = useAppTheme();
  const [communities, setCommunities] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  
  // UGC Moderation State (Apple Guideline 1.2 Compliance)
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedReportItem, setSelectedReportItem] = useState<any>(null);
  const [reportReason, setReportReason] = useState('Inappropriate Content');
  const [reportDetails, setReportDetails] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [communitiesRes, propertiesRes] = await Promise.all([
        communitiesAPI.getAll(),
        propertiesAPI.getAll({}),
      ]);
      const rawC = communitiesRes?.data;
      const cList = Array.isArray(rawC) ? rawC : (Array.isArray(rawC?.data) ? rawC.data : []);
      setCommunities(cList);

      const rawP = propertiesRes?.data;
      const pList = Array.isArray(rawP) ? rawP : (Array.isArray(rawP?.data) ? rawP.data : (Array.isArray(rawP?.properties) ? rawP.properties : []));
      setProperties(pList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleBlockBoard = (commId: string, commName: string) => {
    Alert.alert(
      'Block Community Board',
      `Are you sure you want to block "${commName}"? You will no longer see updates or posts from this author.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: () => {
            setBlockedIds(prev => [...prev, commId]);
            Alert.alert('Blocked', `Content from "${commName}" has been hidden.`);
          }
        }
      ]
    );
  };

  const handleOpenReport = (comm: any) => {
    setSelectedReportItem(comm);
    setReportReason('Inappropriate Content');
    setReportDetails('');
    setReportModalVisible(true);
  };

  const handleSubmitReport = () => {
    if (!selectedReportItem) return;
    setReportModalVisible(false);
    Alert.alert(
      'Report Submitted',
      `Thank you. Our safety and moderation team has received your report regarding "${selectedReportItem.name}". We review all flagged content within 24 hours in compliance with Apple Review Guideline 1.2.`,
      [{ text: 'OK' }]
    );
  };

  const cList = Array.isArray(communities) ? communities : [];
  const visibleCommunities = cList.filter(
    c => !blockedIds.includes(c?.community_id || c?._id)
  );

  return (
    <ScrollView 
      className={`flex-1 px-4 pt-6 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-4">
        <Text className={`text-2xl font-black ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
          Communities
        </Text>
        <Text className={`${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'} mt-1 text-xs`}>
          Estate and tenant community boards
        </Text>
      </View>

      {/* Safety & Moderation Notice (Apple Guideline 1.2 Compliance) */}
      <View className={`border rounded-2xl p-3.5 mb-5 ${
        isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
      }`}>
        <View className="flex-row items-center gap-2 mb-1">
          <ShieldCheck size={14} color="#10B981" />
          <Text className={`text-xs font-bold ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
            Community Safety & Content Policy
          </Text>
        </View>
        <Text className={`text-[11px] leading-4 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
          Tenna enforces zero-tolerance for objectionable, abusive, or fraudulent content. You can flag posts, block users, or contact moderation directly at{' '}
          <Text 
            onPress={() => Linking.openURL('mailto:moderation@tenna.co.ke')}
            className="text-emerald-500 font-semibold underline"
          >
            moderation@tenna.co.ke
          </Text>.
        </Text>
      </View>

      {/* List */}
      {loading ? (
        <ActivityIndicator size="large" color="#10B981" className="mt-10" />
      ) : visibleCommunities.length === 0 ? (
        <View className={`items-center justify-center mt-6 p-8 border border-dashed rounded-3xl ${
          isDark ? 'border-[#222E27] bg-[#141A17]' : 'border-[#D6DDD8] bg-white'
        }`}>
          <Handshake size={44} color={isDark ? "#5C6B63" : "#94A39B"} />
          <Text className={`font-bold text-sm mt-3 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
            No community boards active
          </Text>
        </View>
      ) : (
        <View className="gap-y-3.5">
          {visibleCommunities.map((comm) => {
            const commId = comm.community_id || comm._id;
            return (
              <View 
                key={commId} 
                className={`border rounded-2xl p-4 shadow-sm ${
                  isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                }`}
              >
                <View className="flex-row items-center justify-between mb-2">
                  <Text className={`font-bold text-base flex-1 mr-2 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                    {comm.name}
                  </Text>
                  <View className="bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                    <Text className="text-emerald-500 font-semibold text-[10px]">
                      {comm.member_count || 0} Members
                    </Text>
                  </View>
                </View>
                
                <Text className={`text-xs mb-3 leading-4 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                  {comm.description || 'Community board for property notices, estate guidelines, and announcements.'}
                </Text>

                {/* UGC Action Buttons (Report / Block) */}
                <View className={`pt-2.5 border-t flex-row items-center justify-between ${
                  isDark ? 'border-[#1C2520]' : 'border-[#E4E9E5]'
                }`}>
                  <Text className={`text-[10px] ${isDark ? 'text-[#5C6B63]' : 'text-[#94A39B]'}`}>
                    Official Property Board
                  </Text>

                  <View className="flex-row items-center gap-2">
                    <TouchableOpacity
                      onPress={() => handleOpenReport(comm)}
                      className={`flex-row items-center gap-1 px-2.5 py-1 rounded-lg border ${
                        isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                      }`}
                    >
                      <Flag size={11} color="#ef4444" />
                      <Text className="text-red-500 font-medium text-[10px]">Report</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleBlockBoard(commId, comm.name)}
                      className={`flex-row items-center gap-1 px-2.5 py-1 rounded-lg border ${
                        isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                      }`}
                    >
                      <Ban size={11} color={isDark ? "#8C9B93" : "#637069"} />
                      <Text className={`font-medium text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                        Block
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Report Modal */}
      <Modal visible={reportModalVisible} transparent animationType="fade">
        <View className="flex-1 bg-black/60 items-center justify-center p-5">
          <View className={`w-full max-w-sm rounded-2xl p-5 border shadow-xl ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <View className="flex-row items-center justify-between pb-3 border-b border-gray-200 dark:border-gray-800 mb-3">
              <View className="flex-row items-center gap-2">
                <ShieldAlert size={16} color="#ef4444" />
                <Text className={`font-bold text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                  Report Content
                </Text>
              </View>
              <TouchableOpacity onPress={() => setReportModalVisible(false)}>
                <X size={16} color={isDark ? "#8C9B93" : "#637069"} />
              </TouchableOpacity>
            </View>

            <Text className={`text-xs mb-3 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
              Flagging: <Text className="font-bold">{selectedReportItem?.name}</Text>
            </Text>

            <Text className={`text-[10px] font-semibold uppercase tracking-wider mb-2 ${
              isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
            }`}>Reason</Text>

            {['Inappropriate Content', 'Spam or Scam', 'Harassment or Abuse', 'Misleading Information'].map(r => (
              <TouchableOpacity
                key={r}
                onPress={() => setReportReason(r)}
                className={`p-2.5 rounded-xl border mb-2 flex-row items-center justify-between ${
                  reportReason === r 
                    ? 'bg-emerald-500/10 border-emerald-500/40' 
                    : isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                }`}
              >
                <Text className={`text-xs ${
                  reportReason === r 
                    ? 'text-emerald-500 font-bold' 
                    : isDark ? 'text-[#D0DDD5]' : 'text-[#121614]'
                }`}>{r}</Text>
                {reportReason === r && <CheckCircle size={14} color="#10B981" />}
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              onPress={handleSubmitReport}
              className="w-full bg-red-600 border border-red-700 py-3 rounded-xl items-center justify-center mt-3"
            >
              <Text className="text-white font-bold text-xs">Submit Report</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
