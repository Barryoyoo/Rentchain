import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { communitiesAPI } from '../../../services/api';
import { Wrench, Plus, Clock, CheckCircle, Info, Calendar } from 'lucide-react-native';

export default function MaintenanceRequestsScreen() {
  const { user } = useAuth();
  const isTenant = user?.role === 'tenant';

  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = isTenant
        ? await communitiesAPI.getMyRequests()
        : await communitiesAPI.getAllRequests();
      const raw = response?.data;
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw?.requests) ? raw.requests : []));
      setRequests(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async () => {
    if (!formData.title || !formData.description) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      await communitiesAPI.submitRequest(formData);
      Alert.alert('Success', 'Service request pushed! Your agent has been notified.');
      setFormData({ title: '', description: '', priority: 'medium' });
      fetchData();
    } catch (err) {
      Alert.alert('Error', 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <Clock size={12} color="#eab308" />;
      case 'in-progress': return <Info size={12} color="#3b82f6" />;
      case 'resolved': return <CheckCircle size={12} color="#10B981" />;
      default: return <Clock size={12} color="#ffffff60" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'text-yellow-500';
      case 'in-progress': return 'text-blue-500';
      case 'resolved': return 'text-[#10B981]';
      default: return 'text-white/60';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-500';
      case 'medium': return 'text-yellow-500';
      case 'low': return 'text-[#10B981]';
      default: return 'text-white/60';
    }
  };

  return (
    <ScrollView className="flex-1 bg-black px-4 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="mb-6 flex-row justify-between items-center">
        <View>
          <Text className="text-3xl font-bold text-white">Service Requests</Text>
          <Text className="text-white/60 mt-1">
            {isTenant ? 'Report issues & track status' : 'Track tenant service requests'}
          </Text>
        </View>
      </View>

      {isTenant && (
        <View className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6">
          <View className="flex-row items-center mb-4">
            <Plus size={20} color="#10B981" />
            <Text className="text-lg font-bold text-white ml-2">New Request</Text>
          </View>

          <View className="gap-y-4">
            <View>
              <Text className="text-white/80 text-sm mb-1 font-bold">Issue Title *</Text>
              <TextInput
                className="bg-white/10 border border-white/20 text-white p-3 rounded-xl"
                placeholder="e.g., Leaking Kitchen Sink"
                placeholderTextColor="#ffffff50"
                value={formData.title}
                onChangeText={(t) => setFormData(p => ({ ...p, title: t }))}
              />
            </View>

            <View>
              <Text className="text-white/80 text-sm mb-1 font-bold">Priority</Text>
              <View className="flex-row gap-2">
                {['low', 'medium', 'high'].map(p => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => setFormData(f => ({ ...f, priority: p }))}
                    className={`flex-1 py-2 rounded-lg items-center border ${formData.priority === p ? 'border-[#10B981] bg-[#10B981]/20' : 'border-white/20'}`}
                  >
                    <Text className={`capitalize font-bold text-xs ${formData.priority === p ? 'text-[#10B981]' : 'text-white/60'}`}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View>
              <Text className="text-white/80 text-sm mb-1 font-bold">Description *</Text>
              <TextInput
                className="bg-white/10 border border-white/20 text-white p-3 rounded-xl min-h-[80px]"
                placeholder="Details of the issue..."
                placeholderTextColor="#ffffff50"
                multiline
                textAlignVertical="top"
                value={formData.description}
                onChangeText={(t) => setFormData(p => ({ ...p, description: t }))}
              />
            </View>

            <TouchableOpacity 
              onPress={handleSubmit}
              disabled={submitting || !formData.title || !formData.description}
              className={`w-full py-3 rounded-xl flex-row justify-center items-center ${submitting || !formData.title || !formData.description ? 'bg-white/10' : 'bg-[#10B981]'}`}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Wrench size={16} color={submitting || !formData.title || !formData.description ? '#ffffff50' : '#fff'} />
                  <Text className={`font-bold ml-2 ${submitting || !formData.title || !formData.description ? 'text-white/50' : 'text-white'}`}>
                    Push Request
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      <Text className="text-xl font-bold text-white mb-4">
        {isTenant ? 'My Requests' : 'Incoming Requests'}
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#10B981" className="mt-4" />
      ) : requests.length === 0 ? (
        <View className="bg-white/5 rounded-2xl p-8 items-center justify-center">
          <Text className="text-white/60 italic text-sm">No active service requests.</Text>
        </View>
      ) : (
        <View className="gap-y-3">
          {(Array.isArray(requests) ? requests : []).map((req) => (
            <View key={req.request_id} className="bg-white/5 border border-white/10 rounded-xl p-4">
              <View className="flex-row justify-between items-start mb-2">
                <View className="flex-1 mr-2">
                  {!isTenant && req.tenant_name && (
                    <Text className="text-white/60 text-xs font-semibold mb-1">{req.tenant_name}</Text>
                  )}
                  <Text className="text-white font-bold">{req.title}</Text>
                  <Text className="text-white/60 text-xs mt-1" numberOfLines={2}>{req.description}</Text>
                </View>
                <View className="items-end">
                  <View className="flex-row items-center gap-1 mb-1">
                    {getStatusIcon(req.status)}
                    <Text className={`font-bold text-[10px] capitalize ${getStatusColor(req.status)}`}>
                      {req.status}
                    </Text>
                  </View>
                  <Text className={`text-[10px] uppercase tracking-widest font-black ${getPriorityColor(req.priority)}`}>
                    {req.priority}
                  </Text>
                </View>
              </View>
              <View className="border-t border-white/10 pt-2 mt-2 flex-row items-center gap-1">
                <Calendar size={12} color="#ffffff60" />
                <Text className="text-white/60 text-xs">{new Date(req.created_at).toLocaleDateString()}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
