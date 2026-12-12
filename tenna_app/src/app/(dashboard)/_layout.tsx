import React, { useEffect } from 'react';
import { Tabs, useRouter, useRootNavigationState } from 'expo-router';
import { AppHeader } from '../../components/ui/AppHeader';
import { useAuth } from '../../contexts/AuthContext';

export default function DashboardLayout() {
  const { isAuthenticated, loading, isPending } = useAuth();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (!navigationState?.key) return;
    if (!loading) {
      if (!isAuthenticated) {
        router.replace('/(auth)/login');
      } else if (isPending) {
        router.replace('/(auth)/pending-approval' as any);
      }
    }
  }, [navigationState?.key, loading, isAuthenticated, isPending]);

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        header: ({ route, options }) => <AppHeader title={options.title || 'Tenna'} />,
        tabBarStyle: { display: 'none' }, // Completely hides the bottom tab bar
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Dashboard' }} />
      <Tabs.Screen name="properties/index" options={{ title: 'Properties' }} />
      <Tabs.Screen name="properties/[id]" options={{ headerShown: false }} />
      <Tabs.Screen name="properties/[id]/edit" options={{ headerShown: false }} />
      <Tabs.Screen name="properties/new" options={{ headerShown: false }} />
      <Tabs.Screen name="tenants/index" options={{ title: 'Tenants' }} />
      <Tabs.Screen name="tenants/[id]/lease" options={{ headerShown: false }} />
      <Tabs.Screen name="transactions/index" options={{ title: 'Transactions' }} />
      <Tabs.Screen name="verifications/index" options={{ title: 'Verifications' }} />
      <Tabs.Screen name="analytics/index" options={{ title: 'Analytics' }} />
      <Tabs.Screen name="communities/index" options={{ title: 'Communities' }} />
      <Tabs.Screen name="settings/index" options={{ title: 'Settings' }} />
      <Tabs.Screen name="users/index" options={{ title: 'Users' }} />
      <Tabs.Screen name="maintenance/index" options={{ title: 'Maintenance' }} />
      <Tabs.Screen name="rent/index" options={{ title: 'Rent & Leases' }} />
      <Tabs.Screen name="bookings/index" options={{ title: 'Stay & BnB Operations' }} />
      <Tabs.Screen name="notifications/index" options={{ title: 'Notifications' }} />
      <Tabs.Screen name="auditlogs/index" options={{ title: 'Audit Logs' }} />
      <Tabs.Screen name="superadmin-companies/index" options={{ title: 'Agencies' }} />
      <Tabs.Screen name="superadmin-billing/index" options={{ title: 'Billing' }} />
    </Tabs>
  );
}
