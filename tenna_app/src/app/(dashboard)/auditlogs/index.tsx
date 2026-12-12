import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { auditLogsAPI } from '../../../services/api';
import { FileText, Search, User, Building2, ShieldCheck, DollarSign, Users } from 'lucide-react-native';

export default function AuditLogsScreen() {
  const { isAdmin } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const response = await auditLogsAPI.getAll({ limit: 200 });
      const raw = response?.data;
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw?.logs) ? raw.logs : []));
      setLogs(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) fetchLogs();
  }, [isAdmin]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const getActionColor = (action: string) => {
    const baseAction = action.split('_')[0];
    switch (baseAction) {
      case 'login': case 'login_2fa': case 'create': case 'approve': case 'unfreeze': return 'text-[#10B981]';
      case 'update': case 'freeze': return 'text-yellow-500';
      case 'delete': case 'reject': return 'text-red-500';
      default: return 'text-white/60';
    }
  };

  const getResourceIcon = (resourceType: string) => {
    switch (resourceType) {
      case 'user': return <User size={14} color="#10B981" />;
      case 'property': return <Building2 size={14} color="#3b82f6" />;
      case 'verification': return <ShieldCheck size={14} color="#eab308" />;
      case 'transaction': return <DollarSign size={14} color="#a855f7" />;
      case 'tenant': return <Users size={14} color="#10B981" />;
      case 'auth': return <ShieldCheck size={14} color="#10B981" />;
      default: return <FileText size={14} color="#ffffff60" />;
    }
  };

  const logList = Array.isArray(logs) ? logs : [];
  const filteredLogs = logList.filter(log =>
    log?.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log?.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log?.resource_id?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAdmin) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <Text className="text-white">Access Denied. Only system administrators can view audit logs.</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-black px-4 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="mb-6">
        <Text className="text-3xl font-bold text-white">Audit Logs</Text>
        <Text className="text-white/60 mt-1">Track system activities & changes</Text>
      </View>

      <View className="flex-row items-center bg-white/10 rounded-xl px-4 py-2 mb-6 border border-white/20">
        <Search size={20} color="#ffffff60" />
        <TextInput
          className="flex-1 text-white ml-2 p-2"
          placeholder="Search logs..."
          placeholderTextColor="#ffffff50"
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#10B981" className="mt-10" />
      ) : filteredLogs.length === 0 ? (
        <View className="bg-white/5 rounded-2xl p-8 items-center justify-center mt-4">
          <FileText size={48} color="#ffffff60" />
          <Text className="text-white/60 text-lg mt-4">No logs found</Text>
        </View>
      ) : (
        <View className="gap-y-3">
          {filteredLogs.map((log) => (
            <View key={log.log_id} className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <View className="flex-row justify-between items-start mb-2">
                <View className="flex-row items-center gap-2 flex-1">
                  <View className="w-6 h-6 rounded-full bg-[#10B981]/20 items-center justify-center">
                    <Text className="text-[#10B981] text-[10px] font-bold">
                      {log.user_email?.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text className="text-white font-bold text-xs" numberOfLines={1}>{log.user_email}</Text>
                </View>
                <Text className="text-white/40 text-[10px] font-mono">{formatDate(log.created_at)}</Text>
              </View>

              <View className="flex-row justify-between items-center mb-2">
                <Text className={`font-bold text-xs capitalize ${getActionColor(log.action)}`}>
                  {log.action.replace(/_/g, ' ')}
                </Text>
                <View className="flex-row items-center gap-1 bg-black/40 px-2 py-1 rounded">
                  {getResourceIcon(log.resource_type)}
                  <Text className="text-white/60 text-[10px] capitalize ml-1">{log.resource_type}</Text>
                </View>
              </View>


              {log.details && Object.keys(log.details).length > 0 && (
                <View className="bg-black/40 p-2 rounded border border-white/5 mt-2">
                  <Text className="text-white/60 text-[10px] font-mono" numberOfLines={2}>
                    {JSON.stringify(log.details)}
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
