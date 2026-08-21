import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { usersAPI } from '../../../services/api';
import { Users as UsersIcon, Search, UserCircle, ShieldCheck, User as UserIcon, CheckCircle, Snowflake, Trash, Key, MoreVertical } from 'lucide-react-native';

export default function UsersScreen() {
  const { isAdmin, user: currentUser } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await usersAPI.getAll({});
      setUsers(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) fetchUsers();
  }, [isAdmin]);

  const handleAction = async (userId: string, action: string, userName: string) => {
    Alert.alert(
      `${action.charAt(0).toUpperCase() + action.slice(1)} User`,
      `Are you sure you want to ${action} ${userName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Confirm', 
          style: action === 'delete' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              switch (action) {
                case 'approve': await usersAPI.approve(userId); break;
                case 'freeze': await usersAPI.freeze(userId); break;
                case 'unfreeze': await usersAPI.unfreeze(userId); break;
                case 'delete': await usersAPI.delete(userId); break;
              }
              Alert.alert('Success', `User ${action}d successfully`);
              fetchUsers();
            } catch (err) {
              Alert.alert('Error', 'Action failed');
            }
          }
        }
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-[#1E3A2F]';
      case 'pending': return 'text-yellow-500';
      case 'frozen': return 'text-blue-500';
      case 'deleted': return 'text-red-500';
      default: return 'text-white/60';
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <ShieldCheck size={16} color="#1E3A2F" />;
      case 'agent': return <UserCircle size={16} color="#3b82f6" />;
      default: return <UserIcon size={16} color="#ffffff60" />;
    }
  };

  const filteredUsers = users.filter(u =>
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAdmin) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <Text className="text-white">You don't have permission to view this page.</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-black px-4 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="mb-6">
        <Text className="text-3xl font-bold text-white">User Management</Text>
        <Text className="text-white/60 mt-1">Manage users, roles & approvals</Text>
      </View>

      <View className="flex-row items-center bg-white/10 rounded-xl px-4 py-2 mb-6 border border-white/20">
        <Search size={20} color="#ffffff60" />
        <TextInput
          className="flex-1 text-white ml-2 p-2"
          placeholder="Search users..."
          placeholderTextColor="#ffffff50"
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1E3A2F" className="mt-10" />
      ) : filteredUsers.length === 0 ? (
        <View className="bg-white/5 rounded-2xl p-8 items-center justify-center mt-4">
          <UsersIcon size={48} color="#ffffff60" />
          <Text className="text-white/60 text-lg mt-4">No users found</Text>
        </View>
      ) : (
        <View className="gap-y-4">
          {filteredUsers.map((u) => (
            <View key={u.user_id} className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <View className="flex-row justify-between items-start mb-4 border-b border-white/10 pb-4">
                <View className="flex-row items-center flex-1">
                  <View className="w-10 h-10 rounded-full bg-[#1E3A2F]/20 items-center justify-center">
                    <Text className="text-[#1E3A2F] font-bold text-lg">{u.name?.charAt(0) || 'U'}</Text>
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-white font-bold">{u.name}</Text>
                    <Text className="text-white/60 text-xs">{u.email}</Text>
                  </View>
                </View>
                <View className="items-end">
                  <Text className={`font-bold text-[10px] uppercase tracking-widest ${getStatusColor(u.status)}`}>
                    {u.status}
                  </Text>
                  <Text className="text-white/40 text-[10px] mt-1">{new Date(u.created_at).toLocaleDateString()}</Text>
                </View>
              </View>

              <View className="flex-row justify-between items-center">
                <View className="flex-row items-center gap-4">
                  <View className="flex-row items-center gap-1 bg-black/40 px-2 py-1 rounded">
                    {getRoleIcon(u.role)}
                    <Text className="text-white/80 text-xs capitalize ml-1">{u.role}</Text>
                  </View>
                  {u.has_2fa && (
                    <View className="flex-row items-center gap-1">
                      <ShieldCheck size={12} color="#1E3A2F" />
                      <Text className="text-[#1E3A2F] text-[10px] uppercase font-bold tracking-widest">2FA</Text>
                    </View>
                  )}
                </View>

                {u.user_id !== currentUser?.user_id && u.role !== 'admin' && (
                  <View className="flex-row gap-2">
                    {u.status === 'pending' && (
                      <TouchableOpacity onPress={() => handleAction(u.user_id, 'approve', u.name)} className="bg-[#1E3A2F] px-3 py-1.5 rounded-lg flex-row items-center">
                        <CheckCircle size={12} color="#fff" />
                        <Text className="text-white font-bold text-[10px] ml-1">APPROVE</Text>
                      </TouchableOpacity>
                    )}
                    {u.status === 'active' && (
                      <TouchableOpacity onPress={() => handleAction(u.user_id, 'freeze', u.name)} className="bg-blue-500/20 px-3 py-1.5 rounded-lg flex-row items-center border border-blue-500/50">
                        <Snowflake size={12} color="#3b82f6" />
                        <Text className="text-blue-500 font-bold text-[10px] ml-1">FREEZE</Text>
                      </TouchableOpacity>
                    )}
                    {u.status === 'frozen' && (
                      <TouchableOpacity onPress={() => handleAction(u.user_id, 'unfreeze', u.name)} className="bg-[#1E3A2F]/20 px-3 py-1.5 rounded-lg flex-row items-center border border-[#1E3A2F]/50">
                        <CheckCircle size={12} color="#1E3A2F" />
                        <Text className="text-[#1E3A2F] font-bold text-[10px] ml-1">UNFREEZE</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity onPress={() => handleAction(u.user_id, 'delete', u.name)} className="bg-red-500/20 px-3 py-1.5 rounded-lg flex-row items-center border border-red-500/50">
                      <Trash size={12} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
