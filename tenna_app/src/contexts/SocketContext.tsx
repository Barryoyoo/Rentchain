import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Alert } from 'react-native';
import { SecurityService } from '@/services/security';

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
}

const SocketContext = createContext<SocketContextType>({ socket: null, connected: false });

import { API_URL, getBackendURL } from '../services/client';
import { useAuth } from './AuthContext';

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const activeUrl = getBackendURL();
    const s = io(activeUrl, {
      transports: ['websocket'],
      reconnectionAttempts: 8,
      reconnectionDelay: 2000,
    });

    s.on('connect', () => {
      setConnected(true);
      // Join tenant real-time room to receive targeted payment & lease updates
      const tenantId = user?.tenant_id || user?.user_id || user?.id || user?._id;
      if (tenantId) {
        s.emit('subscribe:tenant', tenantId);
      }
      if (user?.property_id) {
        s.emit('subscribe:property', user.property_id);
      }
    });

    s.on('disconnect', () => {
      setConnected(false);
    });

    // Real-time Mobile Live Notification
    s.on('payment:confirmed', (data: any) => {
      SecurityService.triggerHaptic('success');
      Alert.alert(
        'M-Pesa Payment Confirmed',
        `Received KES ${Number(data?.amount || 0).toLocaleString()} for ${data?.title || 'Rent'}. Payment verified.`
      );
    });

    s.on('maintenance:updated', (data: any) => {
      SecurityService.triggerHaptic('light');
      Alert.alert('Maintenance Update', `Status updated: ${data?.status || 'Active'}`);
    });

    s.on('booking:new', (data: any) => {
      SecurityService.triggerHaptic('success');
      Alert.alert(
        'New Reservation Received',
        `New booking for ${data?.property_title || 'your property'} from ${data?.guest_name || 'a guest'}.`
      );
    });

    s.on('booking:confirmed', (data: any) => {
      SecurityService.triggerHaptic('success');
      Alert.alert(
        'Booking Confirmed',
        `Your reservation has been confirmed. Check-in: ${data?.check_in || 'Upcoming'}`
      );
    });

    s.on('notification:new', (data: any) => {
      SecurityService.triggerHaptic('light');
      if (data?.title) {
        Alert.alert(data.title, data.message || data.body || '');
      }
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
