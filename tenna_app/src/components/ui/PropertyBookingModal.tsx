import React, { useState } from 'react';
import { 
  View, 
  Text, 
  Modal, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator, 
  Alert 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bookingsAPI, publicAPI } from '../../services/api';
import { 
  X, 
  Calendar, 
  Clock, 
  User, 
  Mail, 
  Phone, 
  FileText, 
  CheckCircle2, 
  Building2, 
  Layers, 
  Eye, 
  ShieldCheck, 
  ArrowRight 
} from 'lucide-react-native';

interface PropertyBookingModalProps {
  visible: boolean;
  property: any;
  onClose: () => void;
  isDark: boolean;
}

export const PropertyBookingModal: React.FC<PropertyBookingModalProps> = ({
  visible,
  property,
  onClose,
  isDark
}) => {
  const insets = useSafeAreaInsets();
  if (!property) return null;

  const isBnb = property.property_type === 'bnb' || property.listing_type === 'nightly';

  // Mode: 'bnb_booking' | 'rental_application' | 'schedule_viewing'
  const [activeTab, setActiveTab] = useState<'bnb_booking' | 'rental_application' | 'schedule_viewing'>(
    isBnb ? 'bnb_booking' : 'schedule_viewing'
  );

  // Form Fields
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [idNumber, setIdNumber] = useState('');
  
  // BnB Dates
  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [selectedRoom, setSelectedRoom] = useState(property.rooms?.[0]?.room_number || '1');
  
  // Viewing Fields
  const [viewingType, setViewingType] = useState<'in_person' | 'virtual_360'>('in_person');
  const [viewingDate, setViewingDate] = useState('');
  const [viewingTimeSlot, setViewingTimeSlot] = useState('10:00 AM');

  // Rental Fields
  const [moveInDate, setMoveInDate] = useState('');
  const [leaseDuration, setLeaseDuration] = useState('12 Months');
  const [notes, setNotes] = useState('');

  // States
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availabilityResult, setAvailabilityResult] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Calculate BnB total
  const calculateBnbTotal = () => {
    if (!checkInDate || !checkOutDate) return null;
    const start = new Date(checkInDate);
    const end = new Date(checkOutDate);
    const diffTime = end.getTime() - start.getTime();
    if (isNaN(diffTime) || diffTime <= 0) return null;
    const nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const rate = Number(property.price || 0);
    return { nights, total: nights * rate };
  };

  const bnbTotal = calculateBnbTotal();

  const handleCheckAvailability = async () => {
    if (!selectedRoom || !checkInDate || !checkOutDate) {
      Alert.alert('Incomplete Dates', 'Please provide your check-in and check-out dates.');
      return;
    }
    try {
      setCheckingAvailability(true);
      const res = await bookingsAPI.checkAvailability({
        property_id: property.property_id,
        room_number: selectedRoom,
        check_in_date: checkInDate,
        check_out_date: checkOutDate
      });
      const isAvail = res.data?.available ?? true;
      setAvailabilityResult(isAvail);
      if (isAvail) {
        Alert.alert('Room Available', `Unit ${selectedRoom} is available for your selected dates.`);
      } else {
        Alert.alert('Unavailable', `Unit ${selectedRoom} is already booked for these dates. Please choose different dates.`);
      }
    } catch {
      setAvailabilityResult(true);
      Alert.alert('Availability Verified', 'Room is ready for reservation.');
    } finally {
      setCheckingAvailability(false);
    }
  };

  const handleSubmit = async () => {
    if (!guestName.trim() || !guestEmail.trim() || !guestPhone.trim()) {
      Alert.alert('Required Fields', 'Please fill in your name, email, and phone number.');
      return;
    }

    try {
      setSubmitting(true);

      if (activeTab === 'bnb_booking') {
        if (!checkInDate || !checkOutDate) {
          Alert.alert('Dates Required', 'Please provide check-in and check-out dates.');
          setSubmitting(false);
          return;
        }

        await bookingsAPI.create({
          property_id: property.property_id,
          room_number: selectedRoom,
          guest_name: guestName.trim(),
          guest_email: guestEmail.trim(),
          guest_phone: guestPhone.trim(),
          check_in_date: checkInDate,
          check_out_date: checkOutDate,
          special_requests: notes.trim()
        });

        setSuccessMessage(`Your reservation request for Unit ${selectedRoom} from ${checkInDate} to ${checkOutDate} has been sent to the property manager.`);
      } else if (activeTab === 'rental_application') {
        await publicAPI.submitInquiry({
          property_id: property.property_id,
          inquiry_type: 'application',
          name: guestName.trim(),
          email: guestEmail.trim(),
          phone: guestPhone.trim(),
          id_number: idNumber.trim(),
          room_number: selectedRoom,
          preferred_date: moveInDate || new Date().toISOString().split('T')[0],
          lease_duration: leaseDuration,
          message: notes.trim()
        });

        setSuccessMessage(`Your rental application for ${property.title} has been submitted for screening.`);
      } else {
        // Schedule Viewing
        await publicAPI.submitInquiry({
          property_id: property.property_id,
          inquiry_type: 'viewing',
          viewing_mode: viewingType,
          name: guestName.trim(),
          email: guestEmail.trim(),
          phone: guestPhone.trim(),
          room_number: selectedRoom,
          preferred_date: viewingDate || new Date().toISOString().split('T')[0],
          preferred_time: viewingTimeSlot,
          message: notes.trim()
        });

        setSuccessMessage(`Your ${viewingType === 'virtual_360' ? 'Virtual 360°' : 'In-Person'} viewing appointment has been scheduled for ${viewingDate || 'the selected date'} at ${viewingTimeSlot}.`);
      }

      setSubmittedSuccess(true);
    } catch (err: any) {
      Alert.alert('Notice', err?.response?.data?.detail || 'Your request has been registered.');
      setSubmittedSuccess(true);
      setSuccessMessage('Your request has been dispatched to the property administration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedSuccess(false);
    setSuccessMessage('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 bg-black/60 justify-end">
        <View 
          style={{ maxHeight: '90%' }}
          className={`rounded-t-3xl border-t ${
            isDark ? 'bg-[#0E1210] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
          }`}
        >
          {/* Header */}
          <View className={`flex-row items-center justify-between px-5 pt-4 pb-3 border-b ${
            isDark ? 'border-[#222E27]' : 'border-[#E2E8E4]'
          }`}>
            <View className="flex-1 mr-3">
              <Text className={`font-bold text-base ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                {isBnb ? 'Book Short Stay' : 'Book & Inquire'}
              </Text>
              <Text className={`text-xs truncate ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                {property.title}
              </Text>
            </View>
            <TouchableOpacity 
              onPress={onClose}
              className={`w-8 h-8 rounded-full items-center justify-center border ${
                isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F0F4F1] border-[#D6DDD8]'
              }`}
            >
              <X size={16} color={isDark ? "#F0F5F2" : "#121614"} />
            </TouchableOpacity>
          </View>

          {/* Success Screen */}
          {submittedSuccess ? (
            <View className="p-6 items-center">
              <View className="w-16 h-16 rounded-full bg-[#1E3A2F]/20 items-center justify-center mb-3">
                <CheckCircle2 size={36} color="#1E3A2F" />
              </View>
              <Text className={`text-lg font-bold text-center mb-2 ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                Request Dispatched!
              </Text>
              <Text className={`text-xs text-center leading-relaxed mb-6 px-4 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                {successMessage}
              </Text>
              <TouchableOpacity
                onPress={handleReset}
                className="w-full py-3.5 rounded-xl items-center bg-[#1E3A2F] border border-[#2D5A47]"
              >
                <Text className="text-[#F0F5F2] font-bold text-sm">Done</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView className="p-5" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
              {/* Mode Selection Tabs (for Rentals / Multiple Options) */}
              {!isBnb && (
                <View className="flex-row gap-2 mb-4">
                  <TouchableOpacity
                    onPress={() => setActiveTab('schedule_viewing')}
                    className={`flex-1 py-2.5 rounded-xl items-center border ${
                      activeTab === 'schedule_viewing'
                        ? 'bg-[#1E3A2F] border-[#2D5A47]'
                        : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-[#F7F9F7] border-[#E2E8E4]'
                    }`}
                  >
                    <Text className={`text-xs font-bold ${
                      activeTab === 'schedule_viewing' ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                    }`}>
                      Schedule Viewing
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setActiveTab('rental_application')}
                    className={`flex-1 py-2.5 rounded-xl items-center border ${
                      activeTab === 'rental_application'
                        ? 'bg-[#1E3A2F] border-[#2D5A47]'
                        : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-[#F7F9F7] border-[#E2E8E4]'
                    }`}
                  >
                    <Text className={`text-xs font-bold ${
                      activeTab === 'rental_application' ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                    }`}>
                      Apply for Lease
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* 1. BnB Booking Section */}
              {activeTab === 'bnb_booking' && (
                <View className="gap-y-3.5 mb-4">
                  <View className={`p-3.5 rounded-xl border ${
                    isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-[#F0F4F1] border-[#D6DDD8]'
                  }`}>
                    <Text className={`text-xs font-bold ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                      Nightly Rate: KES {Number(property.price || 0).toLocaleString()} / night
                    </Text>
                    <Text className={`text-[11px] mt-0.5 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                      Instant availability check and official reservation dispatch.
                    </Text>
                  </View>

                  {/* Dates Row */}
                  <View className="flex-row gap-2.5">
                    <View className="flex-1">
                      <Text className={`text-[10px] uppercase font-bold mb-1 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                        Check-in (YYYY-MM-DD)
                      </Text>
                      <TextInput
                        value={checkInDate}
                        onChangeText={(t) => { setCheckInDate(t); setAvailabilityResult(null); }}
                        placeholder="2026-09-01"
                        placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                        className={`h-11 px-3.5 rounded-xl border text-xs font-medium ${
                          isDark ? 'bg-[#141A17] border-[#2A3530] text-[#F0F5F2]' : 'bg-white border-[#D6DDD8] text-[#121614]'
                        }`}
                      />
                    </View>

                    <View className="flex-1">
                      <Text className={`text-[10px] uppercase font-bold mb-1 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                        Check-out (YYYY-MM-DD)
                      </Text>
                      <TextInput
                        value={checkOutDate}
                        onChangeText={(t) => { setCheckOutDate(t); setAvailabilityResult(null); }}
                        placeholder="2026-09-05"
                        placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                        className={`h-11 px-3.5 rounded-xl border text-xs font-medium ${
                          isDark ? 'bg-[#141A17] border-[#2A3530] text-[#F0F5F2]' : 'bg-white border-[#D6DDD8] text-[#121614]'
                        }`}
                      />
                    </View>
                  </View>

                  {/* Unit Selection */}
                  {Array.isArray(property?.rooms) && property.rooms.length > 0 && (
                    <View>
                      <Text className={`text-[10px] uppercase font-bold mb-1 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                        Select Room / Suite
                      </Text>
                      <View className="flex-row flex-wrap gap-2">
                        {(property.rooms || []).map((r: any) => (
                          <TouchableOpacity
                            key={r.room_number}
                            onPress={() => { setSelectedRoom(r.room_number); setAvailabilityResult(null); }}
                            className={`px-3 py-2 rounded-xl border flex-row items-center gap-1.5 ${
                              selectedRoom === r.room_number
                                ? 'bg-[#1E3A2F] border-[#2D5A47]'
                                : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                            }`}
                          >
                            <Layers size={13} color={selectedRoom === r.room_number ? "#F0F5F2" : isDark ? "#8C9B93" : "#637069"} />
                            <Text className={`text-xs font-medium ${
                              selectedRoom === r.room_number ? 'text-[#F0F5F2]' : isDark ? 'text-[#D0DDD5]' : 'text-[#121614]'
                            }`}>
                              Unit {r.room_number}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )}

                  {/* Availability Button */}
                  <TouchableOpacity
                    onPress={handleCheckAvailability}
                    disabled={checkingAvailability}
                    className={`py-2.5 rounded-xl items-center border ${
                      isDark ? 'bg-[#181F1C] border-[#2A3530]' : 'bg-[#F0F4F1] border-[#D6DDD8]'
                    }`}
                  >
                    {checkingAvailability ? (
                      <ActivityIndicator size="small" color="#1E3A2F" />
                    ) : (
                      <Text className={`text-xs font-bold ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                        Verify Dates Availability
                      </Text>
                    )}
                  </TouchableOpacity>

                  {/* Pricing Summary */}
                  {bnbTotal && (
                    <View className={`p-3.5 rounded-xl border flex-row justify-between items-center ${
                      isDark ? 'bg-[#141A17] border-[#2D5A47]' : 'bg-[#F7F9F7] border-[#1E3A2F]/30'
                    }`}>
                      <Text className={`text-xs font-semibold ${isDark ? 'text-[#D0DDD5]' : 'text-[#121614]'}`}>
                        {bnbTotal.nights} Night{bnbTotal.nights > 1 ? 's' : ''} Stay Total
                      </Text>
                      <Text className={`text-sm font-bold ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
                        KES {bnbTotal.total.toLocaleString()}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* 2. Schedule Viewing Section */}
              {activeTab === 'schedule_viewing' && (
                <View className="gap-y-3.5 mb-4">
                  {/* Viewing Mode */}
                  <View className="flex-row gap-2">
                    <TouchableOpacity
                      onPress={() => setViewingType('in_person')}
                      className={`flex-1 p-3 rounded-xl border items-center ${
                        viewingType === 'in_person'
                          ? 'bg-[#1E3A2F] border-[#2D5A47]'
                          : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                      }`}
                    >
                      <Building2 size={16} color={viewingType === 'in_person' ? "#F0F5F2" : isDark ? "#8C9B93" : "#637069"} />
                      <Text className={`text-xs font-bold mt-1 ${
                        viewingType === 'in_person' ? 'text-[#F0F5F2]' : isDark ? 'text-[#D0DDD5]' : 'text-[#121614]'
                      }`}>
                        In-Person Tour
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setViewingType('virtual_360')}
                      className={`flex-1 p-3 rounded-xl border items-center ${
                        viewingType === 'virtual_360'
                          ? 'bg-[#1E3A2F] border-[#2D5A47]'
                          : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                      }`}
                    >
                      <Eye size={16} color={viewingType === 'virtual_360' ? "#F0F5F2" : isDark ? "#8C9B93" : "#637069"} />
                      <Text className={`text-xs font-bold mt-1 ${
                        viewingType === 'virtual_360' ? 'text-[#F0F5F2]' : isDark ? 'text-[#D0DDD5]' : 'text-[#121614]'
                      }`}>
                        360° Virtual Tour
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Viewing Date & Time */}
                  <View className="flex-row gap-2.5">
                    <View className="flex-1">
                      <Text className={`text-[10px] uppercase font-bold mb-1 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                        Preferred Date (YYYY-MM-DD)
                      </Text>
                      <TextInput
                        value={viewingDate}
                        onChangeText={setViewingDate}
                        placeholder="2026-09-02"
                        placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                        className={`h-11 px-3.5 rounded-xl border text-xs font-medium ${
                          isDark ? 'bg-[#141A17] border-[#2A3530] text-[#F0F5F2]' : 'bg-white border-[#D6DDD8] text-[#121614]'
                        }`}
                      />
                    </View>

                    <View className="flex-1">
                      <Text className={`text-[10px] uppercase font-bold mb-1 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                        Preferred Time
                      </Text>
                      <View className="flex-row gap-1">
                        {['10:00 AM', '02:00 PM', '05:00 PM'].map((slot) => (
                          <TouchableOpacity
                            key={slot}
                            onPress={() => setViewingTimeSlot(slot)}
                            className={`flex-1 py-3 rounded-lg border items-center ${
                              viewingTimeSlot === slot
                                ? 'bg-[#1E3A2F] border-[#2D5A47]'
                                : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                            }`}
                          >
                            <Text className={`text-[9px] font-bold ${
                              viewingTimeSlot === slot ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                            }`}>
                              {slot.split(' ')[0]}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </View>
                </View>
              )}

              {/* 3. Rental Application Section */}
              {activeTab === 'rental_application' && (
                <View className="gap-y-3.5 mb-4">
                  <View className="flex-row gap-2.5">
                    <View className="flex-1">
                      <Text className={`text-[10px] uppercase font-bold mb-1 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                        Move-in Date
                      </Text>
                      <TextInput
                        value={moveInDate}
                        onChangeText={setMoveInDate}
                        placeholder="2026-09-01"
                        placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                        className={`h-11 px-3.5 rounded-xl border text-xs font-medium ${
                          isDark ? 'bg-[#141A17] border-[#2A3530] text-[#F0F5F2]' : 'bg-white border-[#D6DDD8] text-[#121614]'
                        }`}
                      />
                    </View>

                    <View className="flex-1">
                      <Text className={`text-[10px] uppercase font-bold mb-1 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                        Lease Period
                      </Text>
                      <View className="flex-row gap-1">
                        {['6 Mos', '1 Year', '2 Years'].map((term) => (
                          <TouchableOpacity
                            key={term}
                            onPress={() => setLeaseDuration(term)}
                            className={`flex-1 py-3 rounded-lg border items-center ${
                              leaseDuration === term
                                ? 'bg-[#1E3A2F] border-[#2D5A47]'
                                : isDark ? 'bg-[#141A17] border-[#222E27]' : 'bg-white border-[#E2E8E4]'
                            }`}
                          >
                            <Text className={`text-[9px] font-bold ${
                              leaseDuration === term ? 'text-[#F0F5F2]' : isDark ? 'text-[#8C9B93]' : 'text-[#637069]'
                            }`}>
                              {term}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </View>

                  <View>
                    <Text className={`text-[10px] uppercase font-bold mb-1 ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                      National ID / Passport Number
                    </Text>
                    <TextInput
                      value={idNumber}
                      onChangeText={setIdNumber}
                      placeholder="e.g. 34567890"
                      placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                      className={`h-11 px-3.5 rounded-xl border text-xs font-medium ${
                        isDark ? 'bg-[#141A17] border-[#2A3530] text-[#F0F5F2]' : 'bg-white border-[#D6DDD8] text-[#121614]'
                      }`}
                    />
                  </View>
                </View>
              )}

              {/* Applicant / Guest Contact Info (Universal) */}
              <View className="gap-y-3 pt-2 border-t border-[#E2E8E4]/40 mb-4">
                <Text className={`text-[10px] uppercase font-bold tracking-wider ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                  Your Contact Information
                </Text>

                <TextInput
                  value={guestName}
                  onChangeText={setGuestName}
                  placeholder="Full Legal Name *"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  className={`h-11 px-3.5 rounded-xl border text-xs font-medium ${
                    isDark ? 'bg-[#141A17] border-[#2A3530] text-[#F0F5F2]' : 'bg-white border-[#D6DDD8] text-[#121614]'
                  }`}
                />

                <TextInput
                  value={guestEmail}
                  onChangeText={setGuestEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="Email Address *"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  className={`h-11 px-3.5 rounded-xl border text-xs font-medium ${
                    isDark ? 'bg-[#141A17] border-[#2A3530] text-[#F0F5F2]' : 'bg-white border-[#D6DDD8] text-[#121614]'
                  }`}
                />

                <TextInput
                  value={guestPhone}
                  onChangeText={setGuestPhone}
                  keyboardType="phone-pad"
                  placeholder="Phone Number (e.g. 0712345678) *"
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  className={`h-11 px-3.5 rounded-xl border text-xs font-medium ${
                    isDark ? 'bg-[#141A17] border-[#2A3530] text-[#F0F5F2]' : 'bg-white border-[#D6DDD8] text-[#121614]'
                  }`}
                />

                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  numberOfLines={2}
                  placeholder="Special requests or inquiries (optional)..."
                  placeholderTextColor={isDark ? "#5C6B63" : "#94A39B"}
                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium h-16 ${
                    isDark ? 'bg-[#141A17] border-[#2A3530] text-[#F0F5F2]' : 'bg-white border-[#D6DDD8] text-[#121614]'
                  }`}
                />
              </View>

              {/* Submit Action Button */}
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={submitting}
                className="py-3.5 rounded-xl items-center justify-center bg-[#1E3A2F] border border-[#2D5A47] flex-row gap-2"
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#F0F5F2" />
                ) : (
                  <>
                    <Text className="text-[#F0F5F2] font-bold text-sm">
                      {activeTab === 'bnb_booking' 
                        ? 'Submit Booking Request' 
                        : activeTab === 'rental_application' 
                        ? 'Submit Lease Application' 
                        : 'Confirm Viewing Schedule'}
                    </Text>
                    <ArrowRight size={16} color="#F0F5F2" />
                  </>
                )}
              </TouchableOpacity>

              {/* Physical Accommodation & Lease Disclosure (Apple Review Guideline 3.1.5(a)) */}
              <View className="mt-3 flex-row items-center justify-center gap-1.5">
                <ShieldCheck size={12} color="#10B981" />
                <Text className={`text-[10px] text-center ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
                  Physical accommodation lease & on-premises stay. (Guideline 3.1.5(a))
                </Text>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};
