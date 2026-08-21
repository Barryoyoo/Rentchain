import { Tabs } from 'expo-router';
import { Home, Building2, Users } from 'lucide-react-native';

export default function DashboardLayout() {
  return (
    <Tabs screenOptions={{ 
      headerShown: true,
      tabBarActiveTintColor: '#1E3A2F',
      headerStyle: { backgroundColor: '#000' },
      headerTintColor: '#fff',
      tabBarStyle: { backgroundColor: '#000', borderTopColor: '#333' }
    }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => <Home color={color} size={24} />,
        }}
      />
      <Tabs.Screen
        name="properties"
        options={{
          title: 'Properties',
          tabBarIcon: ({ color }) => <Building2 color={color} size={24} />,
        }}
      />
      <Tabs.Screen
        name="tenants"
        options={{
          title: 'Tenants',
          tabBarIcon: ({ color }) => <Users color={color} size={24} />,
        }}
      />
      
      {/* Hide the rest from the bottom tab bar */}
      <Tabs.Screen name="analytics" options={{ href: null, title: 'Analytics' }} />
      <Tabs.Screen name="auditlogs" options={{ href: null, title: 'Audit Logs' }} />
      <Tabs.Screen name="communities" options={{ href: null, title: 'Communities' }} />
      <Tabs.Screen name="maintenance" options={{ href: null, title: 'Maintenance' }} />
      <Tabs.Screen name="rent" options={{ href: null, title: 'Rent & Leases' }} />
      <Tabs.Screen name="settings" options={{ href: null, title: 'Settings' }} />
      <Tabs.Screen name="transactions" options={{ href: null, title: 'Transactions' }} />
      <Tabs.Screen name="users" options={{ href: null, title: 'Users' }} />
      <Tabs.Screen name="verifications" options={{ href: null, title: 'Verifications' }} />
      <Tabs.Screen name="superadmin-companies" options={{ href: null, title: 'Agencies' }} />
      <Tabs.Screen name="superadmin-billing" options={{ href: null, title: 'Billing' }} />
    </Tabs>
  );
}
