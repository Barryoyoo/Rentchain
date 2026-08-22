import React, { useState, useEffect } from 'react';
import { 
   View, 
   Text, 
   TextInput, 
   TouchableOpacity, 
   ImageBackground,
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
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters long');
      return;
    }
    if (role === 'tenant' && (!selectedPropertyId || !roomNumber)) {
      Alert.alert('Error', 'Property and Room Number are required for tenants');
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
    <ImageBackground 
      source={{ uri: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1920&auto=format&fit=crop&q=80' }} 
      className="flex-1"
      resizeMode="cover"
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      <View className={`absolute inset-0 ${isDark ? 'bg-black/75' : 'bg-white/85'}`} />

      {/* Header Bar with Safe Area Insets */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 16) }}
        className="flex-row justify-between items-center px-6 pb-3 z-10"
      >
        <TouchableOpacity 
          onPress={() => router.replace('/')}
          className={`flex-row items-center gap-1.5 px-3.5 py-2 rounded-full border shadow-sm ${
            isDark ? 'bg-black/60 border-white/20' : 'bg-white/90 border-neutral-300'
          }`}
        >
          <ArrowLeft size={16} color={isDark ? "#fff" : "#121614"} />
          <Text className={`font-bold text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>
            Back to Listings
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
          <View className={`border rounded-3xl p-6 shadow-2xl ${
            isDark ? 'bg-black/60 border-white/15' : 'bg-white/95 border-neutral-200 shadow-xl'
          }`}>
            <View className="items-center mb-6">
              <BrandLogo />
              <Text className={`font-black text-xl mt-3 ${
                isDark ? 'text-white' : 'text-neutral-900'
              }`}>Create Account</Text>
            </View>

            <View className="space-y-4 gap-y-3">
              {/* Role Switcher */}
              <View className="space-y-1 gap-y-1">
                <Text className={`font-bold text-xs ml-1 ${
                  isDark ? 'text-white/70' : 'text-neutral-700'
                }`}>I am registering as an:</Text>
                <View className="flex-row space-x-2 gap-x-2">
                  <TouchableOpacity 
                    onPress={() => { setRole('agent'); setShowPropertyDropdown(false); }}
                    className={`flex-1 py-3 rounded-2xl items-center border ${
                      role === 'agent' 
                        ? 'bg-emerald-600 border-emerald-400 shadow-sm' 
                        : isDark ? 'bg-black/40 border-white/20' : 'bg-neutral-100 border-neutral-300'
                    }`}
                  >
                    <Text className={`font-bold text-xs ${
                      role === 'agent' ? 'text-white font-black' : isDark ? 'text-white/70' : 'text-neutral-700'
                    }`}>Agent / Landlord</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    onPress={() => setRole('tenant')}
                    className={`flex-1 py-3 rounded-2xl items-center border ${
                      role === 'tenant' 
                        ? 'bg-emerald-600 border-emerald-400 shadow-sm' 
                        : isDark ? 'bg-black/40 border-white/20' : 'bg-neutral-100 border-neutral-300'
                    }`}
                  >
                    <Text className={`font-bold text-xs ${
                      role === 'tenant' ? 'text-white font-black' : isDark ? 'text-white/70' : 'text-neutral-700'
                    }`}>Tenant</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Name */}
              <View className="space-y-1 gap-y-1">
                <Text className={`font-bold text-xs ml-1 ${
                  isDark ? 'text-white/80' : 'text-neutral-700'
                }`}>Full Name *</Text>
                <TextInput
                  className={`w-full border rounded-xl px-4 py-3 font-medium ${
                    isDark ? 'bg-black/40 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                  placeholder="Enter your full name"
                  placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "#94a3b8"}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              {/* Email */}
              <View className="space-y-1 gap-y-1">
                <Text className={`font-bold text-xs ml-1 ${
                  isDark ? 'text-white/80' : 'text-neutral-700'
                }`}>Email Address *</Text>
                <TextInput
                  className={`w-full border rounded-xl px-4 py-3 font-medium ${
                    isDark ? 'bg-black/40 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                  placeholder="you@example.com"
                  placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "#94a3b8"}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              {/* Phone */}
              <View className="space-y-1 gap-y-1">
                <Text className={`font-bold text-xs ml-1 ${
                  isDark ? 'text-white/80' : 'text-neutral-700'
                }`}>Phone Number</Text>
                <TextInput
                  className={`w-full border rounded-xl px-4 py-3 font-medium ${
                    isDark ? 'bg-black/40 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                  placeholder="+254 700 000 000"
                  placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "#94a3b8"}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>

              {/* Tenant Specific: Property and Room Number */}
              {role === 'tenant' && (
                <>
                  <View className="space-y-1 gap-y-1">
                    <Text className={`font-bold text-xs ml-1 ${
                      isDark ? 'text-white/80' : 'text-neutral-700'
                    }`}>Select Property *</Text>
                    <TouchableOpacity 
                      onPress={() => setShowPropertyDropdown(!showPropertyDropdown)}
                      className={`w-full border rounded-xl px-4 py-3 flex-row justify-between items-center ${
                        isDark ? 'bg-black/40 border-white/20' : 'bg-neutral-50 border-neutral-300'
                      }`}
                    >
                      <Text className={`font-medium text-xs ${
                        selectedPropertyId 
                          ? isDark ? 'text-white' : 'text-neutral-900' 
                          : isDark ? 'text-white/40' : 'text-neutral-400'
                      }`}>
                        {getSelectedPropertyTitle()}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {showPropertyDropdown && (
                    <View className={`border rounded-2xl p-2 max-h-40 ${
                      isDark ? 'bg-neutral-900 border-white/20' : 'bg-white border-neutral-200 shadow-md'
                    }`}>
                      <ScrollView nestedScrollEnabled={true}>
                        {properties.map(p => (
                          <TouchableOpacity
                            key={p.property_id}
                            onPress={() => {
                              setSelectedPropertyId(p.property_id);
                              setShowPropertyDropdown(false);
                            }}
                            className={`p-2.5 rounded-xl border-b last:border-b-0 ${
                              isDark ? 'border-white/10' : 'border-neutral-100'
                            }`}
                          >
                            <Text className={`font-bold text-xs ${
                              isDark ? 'text-white' : 'text-neutral-900'
                            }`}>{p.title}</Text>
                            <Text className={`text-[10px] ${
                              isDark ? 'text-white/50' : 'text-neutral-500'
                            }`}>{p.location}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  )}

                  <View className="space-y-1 gap-y-1">
                    <Text className={`font-bold text-xs ml-1 ${
                      isDark ? 'text-white/80' : 'text-neutral-700'
                    }`}>Room / Unit Number *</Text>
                    <TextInput
                      className={`w-full border rounded-xl px-4 py-3 font-medium ${
                        isDark ? 'bg-black/40 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                      }`}
                      placeholder="e.g. Unit 4B"
                      placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "#94a3b8"}
                      value={roomNumber}
                      onChangeText={setRoomNumber}
                    />
                  </View>
                </>
              )}

              {/* Passwords */}
              <View className="space-y-1 gap-y-1">
                <Text className={`font-bold text-xs ml-1 ${
                  isDark ? 'text-white/80' : 'text-neutral-700'
                }`}>Password *</Text>
                <TextInput
                  className={`w-full border rounded-xl px-4 py-3 font-medium ${
                    isDark ? 'bg-black/40 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                  placeholder="At least 8 characters"
                  placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "#94a3b8"}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </View>

              <View className="space-y-1 gap-y-1">
                <Text className={`font-bold text-xs ml-1 ${
                  isDark ? 'text-white/80' : 'text-neutral-700'
                }`}>Confirm Password *</Text>
                <TextInput
                  className={`w-full border rounded-xl px-4 py-3 font-medium ${
                    isDark ? 'bg-black/40 border-white/20 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                  placeholder="Confirm your password"
                  placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "#94a3b8"}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                />
              </View>

              <TouchableOpacity 
                onPress={handleRegister}
                disabled={loading}
                className="w-full bg-emerald-600 rounded-2xl py-4 items-center justify-center mt-3 shadow-md active:scale-95 border border-emerald-500/30"
              >
                <Text className="text-white font-black text-base">
                  {loading ? 'Creating Account...' : 'Register'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={() => router.push('/(auth)/login' as any)} 
                className="py-2 items-center justify-center mt-1"
              >
                <Text className={`text-xs ${
                  isDark ? 'text-white/80' : 'text-neutral-700'
                }`}>
                  Already have an account? <Text className="text-emerald-500 font-bold">Sign In</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
