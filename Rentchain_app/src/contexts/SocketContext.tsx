import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Alert } from 'react-native';
import { SecurityService } from '@/services/security';

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
}

const SocketContext = createContext<SocketContextType>({ socket: null, connected: false });

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8080';

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const s = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    s.on('connect', () => {
      setConnected(true);
    });

    s.on('disconnect', () => {
      setConnected(false);
    });

    // Real-time Mobile Live Notification
    s.on('payment:confirmed', (data: any) => {
      SecurityService.triggerHaptic('success');
      Alert.alert(
        'M-Pesa Payment Confirmed',
        `Received KES ${Number(data?.amount || 0).toLocaleString()} for ${data?.title || 'Rent'}. Receipt: ${data?.mpesa_receipt_number || 'OK'}`
      );
    });

    s.on('maintenance:updated', (data: any) => {
      SecurityService.triggerHaptic('light');
      Alert.alert('Maintenance Update', `Status updated: ${data?.status || 'Active'}`);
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
