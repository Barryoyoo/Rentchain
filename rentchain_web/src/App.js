import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CompanyProvider, useCompany } from './contexts/CompanyContext';
import { Toaster } from './components/ui/sonner';
import { ChatbotWidget } from './components/ui/ChatbotWidget';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import PendingApproval from './pages/auth/PendingApproval';

import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// Dashboard Layout
import DashboardLayout from './components/layout/DashboardLayout';

// Dashboard Pages
import Dashboard from './pages/dashboard/core/Dashboard';
import Properties from './pages/dashboard/properties/Properties';
import PropertyDetail from './pages/dashboard/properties/PropertyDetail';
import PropertyForm from './pages/dashboard/properties/PropertyForm';
import Tenants from './pages/dashboard/tenants/Tenants';
import Transactions from './pages/dashboard/transactions/Transactions';
import Verifications from './pages/dashboard/verifications/Verifications';
import Analytics from './pages/dashboard/analytics/Analytics';
import Communities from './pages/dashboard/communities/Communities';
import Users from './pages/dashboard/users/Users';
import AuditLogs from './pages/dashboard/auditlogs/AuditLogs';
import Settings from './pages/dashboard/settings/Settings';
import SuperAdminCompanies from './pages/dashboard/superadmin/SuperAdminCompanies';
import SuperAdminBilling from './pages/dashboard/superadmin/SuperAdminBilling';
import LeaseAgreement from './pages/dashboard/tenants/LeaseAgreement';
import TenantRent from './pages/dashboard/tenants/TenantRent';
import MaintenanceRequests from './pages/dashboard/communities/MaintenanceRequests';
import Bookings from './pages/dashboard/bookings/Bookings';

// Public Pages
import Home from './pages/public/Home';
import LandlordLanding from './pages/public/LandlordLanding';
import PublicPropertyView from './pages/public/PublicPropertyView';
import PlatformSecurity from './pages/public/PlatformSecurity';
import SuccessStories from './pages/public/SuccessStories';
import HelpCenter from './pages/public/HelpCenter';
import GetStarted from './pages/public/GetStarted';
import PlatformPrivacy from './pages/public/PlatformPrivacy';
import PublicProperties from './pages/public/PublicProperties';

const IndexRoute = () => {
  const { isSubdomain } = useCompany();
  return isSubdomain ? <LandlordLanding /> : <Home />;
};

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.status === 'pending') {
    return <Navigate to="/pending" replace />;
  }

  return children;
};

// Pending Route Component
const PendingRoute = ({ children }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.status !== 'pending') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Public Route (redirect to dashboard if already logged in)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Admin Route Component (Company Admin or Superadmin)
const AdminRoute = ({ children }) => {
  const { user, isAdmin, loading } = useAuth();
  const isSuper = user?.role === 'superadmin';

  if (loading) return null;
  
  if (!isAdmin && !isSuper) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// SuperAdmin Route Component
const SuperAdminRoute = ({ children }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  
  if (user?.role !== 'superadmin') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

import { AnimatePresence } from 'framer-motion';

function AppRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public Routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicRoute>
            <ForgotPassword />
          </PublicRoute>
        }
      />
      <Route
        path="/reset-password"
        element={
          <PublicRoute>
            <ResetPassword />
          </PublicRoute>
        }
      />

      <Route
        path="/"
        element={<IndexRoute />}
      />

      <Route
        path="/properties"
        element={<PublicProperties />}
      />

      <Route
        path="/properties/:id"
        element={<PublicPropertyView />}
      />
      <Route
        path="/get-started"
        element={<GetStarted />}
      />
      <Route
        path="/platform-security"
        element={<PlatformSecurity />}
      />
      <Route
        path="/pending"
        element={
          <PendingRoute>
            <PendingApproval />
          </PendingRoute>
        }
      />
      <Route
        path="/privacy-policy"
        element={<PlatformPrivacy />}
      />

      <Route
        path="/pending"
        element={
          <PendingRoute>
            <PendingApproval />
          </PendingRoute>
        }
      />

      {/* Protected Dashboard Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="properties" element={<Properties />} />
        <Route path="properties/new" element={<PropertyForm />} />
        <Route path="properties/:id" element={<PropertyDetail />} />
        <Route path="properties/:id/edit" element={<PropertyForm />} />
        <Route path="tenants" element={<Tenants />} />
        <Route path="tenants/:id" element={<Tenants />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="transactions/new" element={<Transactions />} />
        <Route path="verifications" element={<Verifications />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="communities" element={<Communities />} />
        <Route path="bookings" element={<Bookings />} />
        <Route path="settings" element={<Settings />} />
        <Route path="tenants/:id/lease" element={<LeaseAgreement />} />
        <Route path="lease" element={<LeaseAgreement />} />
        <Route path="rent" element={<TenantRent />} />
        <Route path="maintenance" element={<MaintenanceRequests />} />
        <Route path="profile" element={<Settings />} />

        {/* Admin Only Routes */}
        <Route
          path="users"
          element={
            <AdminRoute>
              <Users />
            </AdminRoute>
          }
        />
        <Route
          path="audit-logs"
          element={
            <AdminRoute>
              <AuditLogs />
            </AdminRoute>
          }
        />

        {/* SuperAdmin Exclusive Routes */}
        <Route
          path="companies"
          element={
            <SuperAdminRoute>
              <SuperAdminCompanies />
            </SuperAdminRoute>
          }
        />
        <Route
          path="billing"
          element={
            <SuperAdminRoute>
              <SuperAdminBilling />
            </SuperAdminRoute>
          }
        />
      </Route>

      {/* 404 - Redirect to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <BrowserRouter>
        <CompanyProvider>
          <AuthProvider>
            <AppRoutes />
            <ChatbotWidget />
            <Toaster position="top-right" richColors />
          </AuthProvider>
        </CompanyProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
