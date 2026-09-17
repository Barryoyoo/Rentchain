import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import { queryClient } from './QueryProvider';
import { getBackendURL } from '../services/client';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const backendUrl = getBackendURL();
    const s = io(backendUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000
    });

    s.on('connect', () => {
      setConnected(true);
      console.log('[WebSocket] Real-time live sync connected to', backendUrl);
    });

    s.on('disconnect', () => {
      setConnected(false);
    });

    // Real-time Payment Confirmation Event
    s.on('payment:confirmed', (data) => {
      toast.success(`M-Pesa Payment Received: KES ${Number(data.amount || 0).toLocaleString()} (Ref: ${data.mpesa_receipt_number || data.id || 'Confirmed'})`);
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    });

    // Real-time Maintenance Update Event
    s.on('maintenance:updated', (data) => {
      toast.info(`Maintenance Ticket Updated: ${data.title || 'Ticket Status Changed'}`);
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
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
};

export const useSocket = () => {
  return useContext(SocketContext);
};
