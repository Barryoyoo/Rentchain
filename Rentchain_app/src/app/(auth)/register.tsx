import React, { useState, useEffect } from 'react';
import { 
   View, 
   Text, 
   TextInput, 
   TouchableOpacity, 
   ImageBackground, 
   KeyboardAvoidingView, 
   Platform,
   SafeAreaView,
   ScrollView,
   Alert
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../../contexts/AuthContext';
import { publicAPI } from '../../services/api';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { router } from 'expo-router';

export default function RegisterScreen() {
  const { register } = useAuth();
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
    const fetchProperties = async () => {
      try {
        const res = await publicAPI.getProperties({});
        setProperties(res.data || []);
      } catch (err) {
        console.error('Failed to load public properties:', err);
      }
    };
    fetchProperties();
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
      source={{ uri: 'https://images.unsplash.com/photo-1669127300649-940337f1487e?w=1920' }} 
      className="flex-1"
    >
      <StatusBar style="light" />
      <View className="absolute inset-0 bg-black/60" />

      <SafeAreaView className="flex-1">
        <View className="flex-row justify-between items-center px-6 pt-4">
          <TouchableOpacity onPress={() => router.push('/(auth)/login' as any)}>
            <Text className="text-white font-bold">← Back</Text>
          </TouchableOpacity>
          <ThemeToggle />
        </View>

        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-center px-6"
        >
          <ScrollView 
            contentContainerStyle={{ paddingVertical: 20 }}
            showsVerticalScrollIndicator={false}
            className="w-full max-w-md mx-auto"
          >
            <View className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6">
              <View className="items-center mb-6">
                <BrandLogo />
                <Text className="text-white font-bold text-xl mt-4">Create Account</Text>
              </View>

              <View className="space-y-4 gap-y-3">
                {/* Role Switcher */}
                <View className="space-y-1 gap-y-1">
                  <Text className="text-white/80 font-medium ml-1">I am a:</Text>
                  <View className="flex-row space-x-2 gap-x-2">
                    <TouchableOpacity 
                      onPress={() => { setRole('agent'); setShowPropertyDropdown(false); }}
                      className={`flex-1 py-3.5 rounded-xl items-center border ${role === 'agent' ? 'bg-[#1E3A2F] border-[#2D5B45]' : 'bg-black/30 border-white/10'}`}
                    >
                      <Text className="text-white font-bold">Agent</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      onPress={() => setRole('tenant')}
                      className={`flex-1 py-3.5 rounded-xl items-center border ${role === 'tenant' ? 'bg-[#1E3A2F] border-[#2D5B45]' : 'bg-black/30 border-white/10'}`}
                    >
                      <Text className="text-white font-bold">Tenant</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Name */}
                <View className="space-y-1 gap-y-1">
                  <Text className="text-white/90 font-medium ml-1">Full Name *</Text>
                  <TextInput
                    className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#1E3A2F]"
                    placeholder="Enter your full name"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={name}
                    onChangeText={setName}
                  />
                </View>

                {/* Email */}
                <View className="space-y-1 gap-y-1">
                  <Text className="text-white/90 font-medium ml-1">Email Address *</Text>
                  <TextInput
                    className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#1E3A2F]"
                    placeholder="you@example.com"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                {/* Phone */}
                <View className="space-y-1 gap-y-1">
                  <Text className="text-white/90 font-medium ml-1">Phone Number</Text>
                  <TextInput
                    className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#1E3A2F]"
                    placeholder="+254 700 000 000"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                  />
                </View>

                {/* Tenant Fields */}
                {role === 'tenant' && (
                  <View className="space-y-4 gap-y-3 border-t border-white/10 pt-3">
                    <View className="space-y-1 gap-y-1">
                      <Text className="text-white/90 font-medium ml-1">Property *</Text>
                      <TouchableOpacity 
                        onPress={() => setShowPropertyDropdown(!showPropertyDropdown)}
                        className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 justify-center"
                      >
                        <Text className="text-white font-medium">{getSelectedPropertyTitle()}</Text>
                      </TouchableOpacity>
                      
                      {showPropertyDropdown && (
                        <View className="bg-[#121614] border border-white/15 rounded-xl max-h-40 overflow-hidden mt-1">
                          <ScrollView nestedScrollEnabled={true}>
                            {properties.map(p => (
                              <TouchableOpacity 
                                key={p.property_id}
                                onPress={() => { setSelectedPropertyId(p.property_id); setShowPropertyDropdown(false); }}
                                className="p-3 border-b border-white/5"
                              >
                                <Text className="text-white">{p.title}</Text>
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                        </View>
                      )}
                    </View>

                    <View className="space-y-1 gap-y-1">
                      <Text className="text-white/90 font-medium ml-1">Room Number *</Text>
                      <TextInput
                        className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#1E3A2F]"
                        placeholder="e.g. A1, 4B"
                        placeholderTextColor="rgba(255,255,255,0.3)"
                        value={roomNumber}
                        onChangeText={setRoomNumber}
                        autoCapitalize="characters"
                      />
                    </View>
                  </View>
                )}

                {/* Password */}
                <View className="space-y-1 gap-y-1 border-t border-white/10 pt-3">
                  <Text className="text-white/90 font-medium ml-1">Password *</Text>
                  <TextInput
                    className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#1E3A2F]"
                    placeholder="At least 8 characters"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                  />
                </View>

                {/* Confirm Password */}
                <View className="space-y-1 gap-y-1">
                  <Text className="text-white/90 font-medium ml-1">Confirm Password *</Text>
                  <TextInput
                    className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#1E3A2F]"
                    placeholder="Repeat password"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    secureTextEntry
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                  />
                </View>

                <TouchableOpacity 
                  onPress={handleRegister}
                  disabled={loading}
                  className="w-full bg-[#1E3A2F] rounded-xl py-4 items-center justify-center mt-4 border border-[#2D5B45]/20"
                >
                  <Text className="text-white font-bold text-lg">
                    {loading ? 'Creating account...' : 'Sign Up'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => router.push('/(auth)/login' as any)}
                  className="py-2 items-center justify-center mt-2"
                >
                  <Text className="text-white/80 text-sm">
                    Already have an account? <Text className="text-[#C87A53] font-bold">Sign In</Text>
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}
