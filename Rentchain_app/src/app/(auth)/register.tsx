import React, { useState, useEffect } from 'react';
import { 
   View, 
   Text, 
   TextInput, 
   TouchableOpacity, 
   KeyboardAvoidingView, 
   Platform, 
   ScrollView, 
   Alert 
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { publicAPI } from '../../services/api';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { ArrowLeft } from 'lucide-react-native';
import { router } from 'expo-router';

export default function RegisterScreen() {
  const { register } = useAuth();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'agent' | 'tenant'>('agent');
  
  const [properties, setProperties] = useState<any[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPropertyDropdown, setShowPropertyDropdown] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchProperties = async () => {
      try {
        const res = await publicAPI.getProperties({});
        if (isMounted) {
          setProperties(res.data || []);
        }
      } catch (err) {
        console.error('Failed to load public properties:', err);
      }
    };
    fetchProperties();
    return () => { isMounted = false; };
  }, []);

  const handleRegister = async () => {
    if (!name || !email || !password) {
      Alert.alert('Notice', 'Please fill in all required fields.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Notice', 'Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Notice', 'Password must be at least 8 characters long.');
      return;
    }
    if (role === 'tenant' && (!selectedPropertyId || !roomNumber)) {
      Alert.alert('Notice', 'Property and Room Number are required for tenants.');
      return;
    }

    setLoading(true);
    try {
      await register({
        name,
        email,
        password,
        phone_number: phone || null,
        role,
        property_id: role === 'tenant' ? selectedPropertyId : undefined,
        room_number: role === 'tenant' ? roomNumber : undefined,
      });
      Alert.alert('Success', 'Account created successfully!');
      router.replace('/(dashboard)');
    } catch (err: any) {
      Alert.alert('Registration Failed', err.response?.data?.detail || err.message || 'Could not register account.');
    } finally {
      setLoading(false);
    }
  };

  const getSelectedPropertyTitle = () => {
    const prop = properties.find(p => p.property_id === selectedPropertyId);
    return prop ? prop.title : 'Select Property';
  };

  return (
    <View className={`flex-1 ${isDark ? 'bg-[#0E1210]' : 'bg-[#F7F9F7]'}`}>
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header Bar with Safe Area Insets */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 16) }}
        className={`flex-row justify-between items-center px-6 pb-3 z-10 border-b ${
          isDark ? 'bg-[#0E1210] border-[#1C2520]' : 'bg-[#F7F9F7] border-[#E4E9E5]'
        }`}
      >
        <TouchableOpacity 
          onPress={() => router.replace('/')}
          className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
            isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
          }`}
        >
          <ArrowLeft size={14} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
          <Text className={`font-semibold text-xs ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>
            Listings
          </Text>
        </TouchableOpacity>
        <ThemeToggle />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-center px-6"
      >
        <ScrollView 
          contentContainerStyle={{ paddingVertical: 20, paddingBottom: 60 }}
          showsVerticalScrollIndicator={false}
          className="w-full max-w-md mx-auto"
        >
          <View className={`border rounded-2xl p-6 shadow-sm ${
            isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}>
            <View className="items-center mb-5">
              <BrandLogo />
              <Text className={`font-bold text-lg mt-2 ${
                isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
              }`}>Create Account</Text>
            </View>

            <View className="gap-y-3.5">
              {/* Role Switcher */}
              <View className="gap-y-1">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                }`}>Account Type</Text>
                <View className="flex-row gap-x-2">
                  <TouchableOpacity 
                    onPress={() => { setRole('agent'); setShowPropertyDropdown(false); }}
                    className={`flex-1 py-2.5 rounded-xl items-center border ${
                      role === 'agent' 
                        ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                        : isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                    }`}
                  >
                    <Text className={`text-xs ${
                      role === 'agent' ? 'text-[#F0F5F2] font-bold' : isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                    }`}>Agent / Landlord</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    onPress={() => setRole('tenant')}
                    className={`flex-1 py-2.5 rounded-xl items-center border ${
                      role === 'tenant' 
                        ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                        : isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                    }`}
                  >
                    <Text className={`text-xs ${
                      role === 'tenant' ? 'text-[#F0F5F2] font-bold' : isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                    }`}>Tenant</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Name */}
              <View className="gap-y-1">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                }`}>Full Name *</Text>
                <TextInput
                  className={`w-full border rounded-xl px-3.5 py-2.5 text-sm ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`}
                  placeholder="Enter full name"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              {/* Email */}
              <View className="gap-y-1">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                }`}>Email Address *</Text>
                <TextInput
                  className={`w-full border rounded-xl px-3.5 py-2.5 text-sm ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`}
                  placeholder="name@domain.com"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              {/* Phone */}
              <View className="gap-y-1">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                }`}>Phone Number</Text>
                <TextInput
                  className={`w-full border rounded-xl px-3.5 py-2.5 text-sm ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`}
                  placeholder="+254 700 000 000"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>

              {/* Tenant Specific: Property and Room Number */}
              {role === 'tenant' && (
                <>
                  <View className="gap-y-1">
                    <Text className={`font-medium text-xs ml-0.5 ${
                      isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                    }`}>Assigned Property *</Text>
                    <TouchableOpacity 
                      onPress={() => setShowPropertyDropdown(!showPropertyDropdown)}
                      className={`w-full border rounded-xl px-3.5 py-2.5 flex-row justify-between items-center ${
                        isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F7F9F7] border-[#D6DDD8]'
                      }`}
                    >
                      <Text className={`text-xs ${
                        selectedPropertyId 
                          ? isDark ? 'text-[#F0F5F2]' : 'text-[#121614]' 
                          : isDark ? 'text-[#5C6B63]' : 'text-[#94A39B]'
                      }`}>
                        {getSelectedPropertyTitle()}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {showPropertyDropdown && (
                    <View className={`border rounded-xl p-2 max-h-40 ${
                      isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#D6DDD8] shadow-md'
                    }`}>
                      <ScrollView nestedScrollEnabled={true}>
                        {properties.map(p => (
                          <TouchableOpacity
                            key={p.property_id}
                            onPress={() => {
                              setSelectedPropertyId(p.property_id);
                              setShowPropertyDropdown(false);
                            }}
                            className={`p-2 rounded-lg border-b last:border-b-0 ${
                              isDark ? 'border-[#222E27]' : 'border-[#EEF2EF]'
                            }`}
                          >
                            <Text className={`font-medium text-xs ${
                              isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
                            }`}>{p.title}</Text>
                            <Text className={`text-[10px] ${
                              isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                            }`}>{p.location}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  )}

                  <View className="gap-y-1">
                    <Text className={`font-medium text-xs ml-0.5 ${
                      isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                    }`}>Room / Unit Number *</Text>
                    <TextInput
                      className={`w-full border rounded-xl px-3.5 py-2.5 text-sm ${
                        isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                      }`}
                      placeholder="e.g. Unit 4B"
                      placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                      value={roomNumber}
                      onChangeText={setRoomNumber}
                    />
                  </View>
                </>
              )}

              {/* Passwords */}
              <View className="gap-y-1">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                }`}>Password *</Text>
                <TextInput
                  className={`w-full border rounded-xl px-3.5 py-2.5 text-sm ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`}
                  placeholder="At least 8 characters"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </View>

              <View className="gap-y-1">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#4A5750]'
                }`}>Confirm Password *</Text>
                <TextInput
                  className={`w-full border rounded-xl px-3.5 py-2.5 text-sm ${
                    isDark ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' : 'bg-[#F7F9F7] border-[#D6DDD8] text-[#121614]'
                  }`}
                  placeholder="Confirm password"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                />
              </View>

              <TouchableOpacity 
                onPress={handleRegister}
                disabled={loading}
                className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3.5 items-center justify-center mt-2"
              >
                <Text className="text-[#F0F5F2] font-bold text-sm">
                  {loading ? 'Creating Account...' : 'Register'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => router.push('/(auth)/login' as any)} 
                className="py-1 items-center justify-center"
              >
                <Text className={`text-xs ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                }`}>
                  Already have an account? <Text className={`font-bold ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>Sign In</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
