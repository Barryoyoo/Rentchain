import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ImageBackground,
  Image,
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  Alert,
  Linking,
  ActivityIndicator 
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { publicAPI } from '../../services/api';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { 
  ArrowLeft, 
  Building2, 
  Home, 
  Briefcase, 
  Info, 
  CheckCircle2, 
  ChevronDown,
  Eye,
  EyeOff
} from 'lucide-react-native';
import { router } from 'expo-router';

type RoleOption = 'tenant' | 'landlord' | 'agent';

export default function RegisterScreen() {
  const { register, registerLandlord } = useAuth();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const [role, setRole] = useState<RoleOption>('tenant');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  
  // Password Visibility States
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Optional tenant unit linking
  const [linkExistingUnit, setLinkExistingUnit] = useState(false);
  const [properties, setProperties] = useState<any[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [showPropertyDropdown, setShowPropertyDropdown] = useState(false);

  const [loading, setLoading] = useState(false);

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
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert('Notice', 'Please fill in all required fields (Name, Email, Password).');
      return;
    }
    if (role === 'landlord' && !companyName.trim()) {
      Alert.alert('Notice', 'Please provide your Company / Portfolio Name.');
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

    setLoading(true);
    try {
      let result: any;
      if (role === 'landlord') {
        result = await registerLandlord({
          name: name.trim(),
          email: email.trim(),
          password,
          phone_number: phone.trim() || null,
          company_name: companyName.trim(),
        });
      } else {
        result = await register({
          name: name.trim(),
          email: email.trim(),
          password,
          phone_number: phone.trim() || null,
          role,
          property_id: (role === 'tenant' && linkExistingUnit) ? selectedPropertyId : undefined,
          room_number: (role === 'tenant' && linkExistingUnit) ? roomNumber.trim() : undefined,
        });
      }

      Alert.alert('Success', 'Account created successfully!');
      if (result.user?.status === 'pending' || role === 'landlord' || role === 'agent') {
        router.replace('/(auth)/pending-approval' as any);
      } else {
        router.replace('/(dashboard)');
      }
    } catch (err: any) {
      Alert.alert('Registration Failed', err.response?.data?.detail || err.message || 'Could not register account.');
    } finally {
      setLoading(false);
    }
  };

  const getSelectedPropertyTitle = () => {
    const list = Array.isArray(properties) ? properties : [];
    const prop = list.find(p => p.property_id === selectedPropertyId);
    return prop ? prop.title : 'Select Property';
  };

  return (
    <ImageBackground 
      source={require('../../../assets/images/bg-login.jpg')}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <StatusBar style="light" />
      {/* Dark Backdrop Overlay matching Web bg-black/50 */}
      <View className="absolute inset-0 bg-black/55" />

      {/* Top Header Bar matching Login screen and Web */}
      <View 
        style={{ paddingTop: Math.max(insets.top + 8, 20) }}
        className="flex-row items-center justify-between px-6 pb-3 z-20"
      >
        <TouchableOpacity 
          onPress={() => router.replace('/')} 
          className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/40 border border-white/20 backdrop-blur-md"
        >
          <ArrowLeft size={14} color="#FFFFFF" />
          <Text className="font-semibold text-xs text-white">
            Listings
          </Text>
        </TouchableOpacity>
        <ThemeToggle />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-center px-5 z-20"
      >
        <ScrollView 
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Glass Card Container Matching Web Design */}
          <View className={`border rounded-3xl p-6 w-full max-w-md mx-auto shadow-2xl ${
            isDark 
              ? 'bg-[#141A17]/95 border-[#2A3530]' 
              : 'bg-white/95 border-white/40'
          }`}>
            {/* Rounded Icon Header */}
            <View className="items-center mb-5">
              <Image 
                source={require('../../../assets/images/logo-banner.png')} 
                style={{ width: 175, height: 48 }} 
                resizeMode="contain" 
                className="mb-2"
              />
              <Text className={`font-bold text-2xl tracking-tight text-center ${
                isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'
              }`}>
                Create Account
              </Text>
              <Text className={`text-center mt-1 text-xs ${
                isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
              }`}>
                Join Kenya's trusted real estate platform
              </Text>
            </View>

            <View className="gap-y-3.5">
              {/* Role Segmented Selector: Tenant | Landlord | Agent */}
              <View className="gap-y-1.5">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                }`}>I am registering as *</Text>
                <View className="flex-row gap-x-2">
                  <TouchableOpacity 
                    onPress={() => { setRole('tenant'); setShowPropertyDropdown(false); }}
                    className={`flex-1 py-2.5 rounded-xl items-center border ${
                      role === 'tenant' 
                        ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                        : isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <Home size={15} color={role === 'tenant' ? '#F0F5F2' : isDark ? '#8C9B93' : '#64748B'} />
                    <Text className={`text-[11px] mt-1 ${
                      role === 'tenant' ? 'text-[#F0F5F2] font-bold' : isDark ? 'text-[#8C9B93]' : 'text-[#64748B]'
                    }`}>Tenant</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    onPress={() => { setRole('landlord'); setShowPropertyDropdown(false); }}
                    className={`flex-1 py-2.5 rounded-xl items-center border ${
                      role === 'landlord' 
                        ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                        : isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <Building2 size={15} color={role === 'landlord' ? '#F0F5F2' : isDark ? '#8C9B93' : '#64748B'} />
                    <Text className={`text-[11px] mt-1 ${
                      role === 'landlord' ? 'text-[#F0F5F2] font-bold' : isDark ? 'text-[#8C9B93]' : 'text-[#64748B]'
                    }`}>Landlord</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    onPress={() => { setRole('agent'); setShowPropertyDropdown(false); }}
                    className={`flex-1 py-2.5 rounded-xl items-center border ${
                      role === 'agent' 
                        ? 'bg-[#1E3A2F] border-[#2D5A47]' 
                        : isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <Briefcase size={15} color={role === 'agent' ? '#F0F5F2' : isDark ? '#8C9B93' : '#64748B'} />
                    <Text className={`text-[11px] mt-1 ${
                      role === 'agent' ? 'text-[#F0F5F2] font-bold' : isDark ? 'text-[#8C9B93]' : 'text-[#64748B]'
                    }`}>Agent</Text>
                  </TouchableOpacity>
                </View>

                {/* Role Description Notice */}
                <View className={`p-2.5 rounded-xl flex-row items-center gap-2 border ${
                  isDark ? 'bg-[#181F1C]/70 border-[#222E27]' : 'bg-[#F0FDF4] border-[#059669]/20'
                }`}>
                  <Info size={14} color="#10B981" />
                  <Text className={`text-[11px] flex-1 ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                    {role === 'tenant' && 'Instant registration! Landlords or agents can assign your unit using your email/phone.'}
                    {role === 'landlord' && 'Property owner portal with automated rent collection, tenant leases, and financial dashboards.'}
                    {role === 'agent' && 'Agency management portal for listing marketing, turnover tracking, and guest operations.'}
                  </Text>
                </View>
              </View>

              {/* Landlord Specific: Company/Portfolio Name */}
              {role === 'landlord' && (
                <View className="gap-y-1.5">
                  <Text className={`font-medium text-xs ml-0.5 ${
                    isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                  }`}>Company / Property Portfolio Name *</Text>
                  <TextInput
                    className={`w-full border rounded-xl px-4 py-3 text-sm ${
                      isDark 
                        ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                    }`}
                    placeholder="e.g. Skyline Holdings Ltd or John Doe Properties"
                    placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                    value={companyName}
                    onChangeText={setCompanyName}
                  />
                </View>
              )}

              {/* Full Name */}
              <View className="gap-y-1.5">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                }`}>Full Name *</Text>
                <TextInput
                  className={`w-full border rounded-xl px-4 py-3 text-sm ${
                    isDark 
                      ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                  }`}
                  placeholder="John Doe"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              {/* Email */}
              <View className="gap-y-1.5">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                }`}>Email Address *</Text>
                <TextInput
                  className={`w-full border rounded-xl px-4 py-3 text-sm ${
                    isDark 
                      ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                  }`}
                  placeholder="your@email.com"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              {/* Phone */}
              <View className="gap-y-1.5">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                }`}>Phone Number</Text>
                <TextInput
                  className={`w-full border rounded-xl px-4 py-3 text-sm ${
                    isDark 
                      ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                  }`}
                  placeholder="+254 700 000 000"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>

              {/* Tenant Specific: Optional Unit Linking */}
              {role === 'tenant' && (
                <View className="mt-0.5">
                  <TouchableOpacity
                    onPress={() => setLinkExistingUnit(!linkExistingUnit)}
                    className="flex-row items-center gap-2 mb-2"
                  >
                    <View className={`w-4 h-4 rounded border items-center justify-center ${
                      linkExistingUnit 
                        ? 'bg-[#10B981] border-[#10B981]' 
                        : isDark ? 'border-[#3B4D43] bg-[#181F1C]' : 'border-[#CBD5E1] bg-white'
                    }`}>
                      {linkExistingUnit && <CheckCircle2 size={12} color="#FFFFFF" />}
                    </View>
                    <Text className={`text-xs font-medium ${isDark ? 'text-[#D0DDD5]' : 'text-[#1E3A2F]'}`}>
                      Link an existing property / room now (Optional)
                    </Text>
                  </TouchableOpacity>

                  {linkExistingUnit && (
                    <View className="gap-y-3 p-3.5 rounded-2xl border border-dashed mb-1 bg-[#10B981]/5 border-[#10B981]/30">
                      <View className="gap-y-1.5">
                        <Text className={`font-medium text-xs ml-0.5 ${
                          isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                        }`}>Select Property</Text>
                        <TouchableOpacity 
                          onPress={() => setShowPropertyDropdown(!showPropertyDropdown)}
                          className={`w-full border rounded-xl px-4 py-3 flex-row justify-between items-center ${
                            isDark 
                              ? 'bg-[#181F1C] border-[#2A3530]' 
                              : 'bg-[#F8FAFC] border-[#E2E8F0]'
                          }`}
                        >
                          <Text className={`text-xs ${
                            selectedPropertyId 
                              ? isDark ? 'text-[#F0F5F2]' : 'text-[#0F172A]' 
                              : isDark ? 'text-[#5C6B63]' : 'text-[#94A3B8]'
                          }`}>
                            {getSelectedPropertyTitle()}
                          </Text>
                          <ChevronDown size={14} color={isDark ? "#8C9B93" : "#64748B"} />
                        </TouchableOpacity>
                      </View>

                      {showPropertyDropdown && (
                        <View className={`border rounded-xl p-2 max-h-40 ${
                          isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-white border-[#E2E8F0] shadow-md'
                        }`}>
                          <ScrollView nestedScrollEnabled={true}>
                            {(Array.isArray(properties) ? properties : []).map(p => (
                              <TouchableOpacity
                                key={p.property_id}
                                onPress={() => {
                                  setSelectedPropertyId(p.property_id);
                                  setShowPropertyDropdown(false);
                                }}
                                className={`p-2 rounded-lg border-b last:border-b-0 ${
                                  isDark ? 'border-[#222E27]' : 'border-[#F1F5F9]'
                                }`}
                              >
                                <Text className={`font-medium text-xs ${
                                  isDark ? 'text-[#F0F5F2]' : 'text-[#0F172A]'
                                }`}>{p.title}</Text>
                                <Text className={`text-[10px] ${
                                  isDark ? 'text-[#8C9B93]' : 'text-[#64748B]'
                                }`}>{p.location}</Text>
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                        </View>
                      )}

                      <View className="gap-y-1.5">
                        <Text className={`font-medium text-xs ml-0.5 ${
                          isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                        }`}>Room / Unit Number</Text>
                        <TextInput
                          className={`w-full border rounded-xl px-4 py-3 text-sm ${
                            isDark 
                              ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                              : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                          }`}
                          placeholder="e.g. Apt 4B or Room 12"
                          placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                          value={roomNumber}
                          onChangeText={setRoomNumber}
                        />
                      </View>
                    </View>
                  )}
                </View>
              )}

              {/* Password with Eye Show/Hide Toggle */}
              <View className="gap-y-1.5">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                }`}>Password *</Text>
                <View className="relative justify-center">
                  <TextInput
                    className={`w-full border rounded-xl pl-4 pr-11 py-3 text-sm ${
                      isDark 
                        ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                    }`}
                    placeholder="Min. 8 chars"
                    placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity 
                    onPress={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 p-1"
                    activeOpacity={0.7}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={isDark ? "#94A39B" : "#64748B"} />
                    ) : (
                      <Eye size={18} color={isDark ? "#94A39B" : "#64748B"} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Confirm Password with Eye Show/Hide Toggle */}
              <View className="gap-y-1.5">
                <Text className={`font-medium text-xs ml-0.5 ${
                  isDark ? 'text-[#D0DDD5]' : 'text-[#334155]'
                }`}>Confirm Password *</Text>
                <View className="relative justify-center">
                  <TextInput
                    className={`w-full border rounded-xl pl-4 pr-11 py-3 text-sm ${
                      isDark 
                        ? 'bg-[#181F1C] border-[#2A3530] text-[#F0F5F2]' 
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                    }`}
                    placeholder="Re-type password"
                    placeholderTextColor={isDark ? "#5C6B63" : "#94A3B8"}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showConfirmPassword}
                  />
                  <TouchableOpacity 
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 p-1"
                    activeOpacity={0.7}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} color={isDark ? "#94A39B" : "#64748B"} />
                    ) : (
                      <Eye size={18} color={isDark ? "#94A39B" : "#64748B"} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Terms and Privacy Policy (Apple Review Guidelines 5.1.1(i) & 3.1.2) */}
              <View className="my-1 px-1">
                <Text className={`text-[11px] text-center leading-4 ${
                  isDark ? 'text-[#8C9B93]' : 'text-[#64748B]'
                }`}>
                  By tapping Create Account, you agree to Tenna's{' '}
                  <Text 
                    onPress={() => Linking.openURL('https://tenna.co.ke/terms')}
                    className={`font-semibold underline ${isDark ? 'text-[#34D399]' : 'text-[#059669]'}`}
                  >
                    Terms of Service
                  </Text>
                  {' '}and{' '}
                  <Text 
                    onPress={() => Linking.openURL('https://tenna.co.ke/privacy')}
                    className={`font-semibold underline ${isDark ? 'text-[#34D399]' : 'text-[#059669]'}`}
                  >
                    Privacy Policy
                  </Text>
                  .
                </Text>
              </View>

              {/* Primary Create Account Submit Button */}
              <TouchableOpacity 
                onPress={handleRegister}
                disabled={loading}
                className="w-full bg-[#1E3A2F] border border-[#2D5A47] rounded-xl py-3.5 items-center justify-center mt-1 shadow-sm"
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="text-[#F0F5F2] font-bold text-sm">
                    {role === 'landlord' ? 'Register Landlord Account' :
                     role === 'agent' ? 'Register Agent Account' : 'Register Tenant Account'}
                  </Text>
                )}
              </TouchableOpacity>

              {/* Already have an account? Sign In link */}
              <View className="mt-2 items-center">
                <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#64748B]'}`}>
                  Already have an account?{' '}
                  <Text 
                    onPress={() => router.push('/(auth)/login' as any)} 
                    className={`font-bold ${isDark ? 'text-[#34D399]' : 'text-[#059669]'}`}
                  >
                    Sign In
                  </Text>
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
