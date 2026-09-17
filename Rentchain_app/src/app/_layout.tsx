import '../global.css';
import React from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../contexts/AuthContext';
import { CompanyProvider } from '../contexts/CompanyContext';
import { ThemeProvider } from '../contexts/ThemeContext';
import { SavedProvider } from '../contexts/SavedContext';
import { SocketProvider } from '../contexts/SocketContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <CompanyProvider>
          <AuthProvider>
            <SavedProvider>
              <SocketProvider>
                <Stack screenOptions={{ headerShown: false }} />
              </SocketProvider>
            </SavedProvider>
          </AuthProvider>
        </CompanyProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
