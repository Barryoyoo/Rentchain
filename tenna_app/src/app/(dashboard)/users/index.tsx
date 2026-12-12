import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useAuth } from '../../../contexts/AuthContext';
import { useAppTheme } from '../../../contexts/ThemeContext';
import { usersAPI } from '../../../services/api';
import { Users as UsersIcon, Search, ShieldCheck, CheckCircle, Snowflake, Trash2 } from 'lucide-react-native';

export default function UsersScreen() {
  const { isAdmin, user: currentUser } = useAuth();
  const { isDark } = useAppTheme();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await usersAPI.getAll();
      const raw = response?.data;
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw?.users) ? raw.users : []));
      setUsers(list);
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

  const userList = Array.isArray(users) ? users : [];
  const filteredUsers = userList.filter(u =>
    u?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u?.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAdmin) {
    return (
      <View className={`flex-1 items-center justify-center p-6 ${isDark ? 'bg-black' : 'bg-neutral-50'}`}>
        <Text className={`font-bold ${isDark ? 'text-white' : 'text-neutral-900'}`}>
          You don't have permission to view this page.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView 
      className={`flex-1 px-4 pt-6 ${isDark ? 'bg-black' : 'bg-neutral-50'}`} 
      contentContainerStyle={{ paddingBottom: 100 }}
    >
      <View className="mb-6">
        <Text className={`text-3xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>
          User Management
        </Text>
        <Text className={`${isDark ? 'text-white/60' : 'text-neutral-500'} mt-1 text-sm`}>
          Manage team members, roles & permissions
        </Text>
      </View>

      {/* Search */}
      <View className={`border rounded-2xl px-4 py-3 flex-row items-center mb-6 shadow-sm ${
        isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
      }`}>
        <Search size={18} color="#10B981" />
        <TextInput 
          className={`flex-1 ml-3 font-medium text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}
          placeholder="Search by name or email..."
          placeholderTextColor={isDark ? "#ffffff50" : "#94a3b8"}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {/* Users List */}
      {loading ? (
        <ActivityIndicator size="large" color="#10B981" className="mt-10" />
      ) : filteredUsers.length === 0 ? (
        <View className={`items-center justify-center mt-6 p-8 border border-dashed rounded-3xl ${
          isDark ? 'border-white/15 bg-neutral-900/50' : 'border-neutral-200 bg-white'
        }`}>
          <UsersIcon size={48} color={isDark ? "#ffffff40" : "#94a3b8"} />
          <Text className={`font-bold text-base mt-3 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            No users found
          </Text>
        </View>
      ) : (
        <View className="gap-y-4">
          {filteredUsers.map((u) => (
            <View 
              key={u.user_id} 
              className={`border rounded-3xl p-5 shadow-lg ${
                isDark ? 'bg-neutral-900 border-white/15' : 'bg-white border-neutral-200'
              }`}
            >
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-row items-center gap-x-3">
                  <View className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/30 items-center justify-center">
                    <Text className="text-emerald-500 font-bold text-base">{u.name?.charAt(0) || 'U'}</Text>
                  </View>
                  <View>
                    <Text className={`font-black text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                      {u.name}
                    </Text>
                    <Text className={`text-xs ${isDark ? 'text-white/60' : 'text-neutral-500'}`}>
                      {u.email}
                    </Text>
                  </View>
                </View>

                <View className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                  <Text className="text-emerald-500 font-bold text-xs capitalize">{u.role}</Text>
                </View>
              </View>

              {/* Actions */}
              <View className={`flex-row gap-2 pt-3 border-t ${isDark ? 'border-white/10' : 'border-neutral-200'}`}>
                {u.status === 'pending' && (
                  <TouchableOpacity 
                    onPress={() => handleAction(u.user_id, 'approve', u.name)}
                    className="flex-1 bg-emerald-600 py-2.5 rounded-xl items-center justify-center active:scale-95"
                  >
                    <Text className="text-white font-bold text-xs">Approve</Text>
                  </TouchableOpacity>
                )}
                {u.status === 'active' && (
                  <TouchableOpacity 
                    onPress={() => handleAction(u.user_id, 'freeze', u.name)}
                    className="flex-1 bg-yellow-500/15 border border-yellow-500/30 py-2.5 rounded-xl items-center justify-center active:scale-95"
                  >
                    <Text className="text-yellow-500 font-bold text-xs">Freeze</Text>
                  </TouchableOpacity>
                )}
                {u.status === 'frozen' && (
                  <TouchableOpacity 
                    onPress={() => handleAction(u.user_id, 'unfreeze', u.name)}
                    className="flex-1 bg-emerald-600/15 border border-emerald-500/30 py-2.5 rounded-xl items-center justify-center active:scale-95"
                  >
                    <Text className="text-emerald-500 font-bold text-xs">Unfreeze</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity 
                  onPress={() => handleAction(u.user_id, 'delete', u.name)}
                  className="w-11 bg-red-500/15 border border-red-500/30 py-2.5 rounded-xl items-center justify-center active:scale-95"
                >
                  <Trash2 size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
