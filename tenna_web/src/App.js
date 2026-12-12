import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CompanyProvider, useCompany } from './contexts/CompanyContext';
import { CurrencyProvider } from './contexts/CurrencyContext';
import { ComparisonProvider } from './contexts/ComparisonContext';
import { QueryProvider } from './contexts/QueryProvider';
import { SocketProvider } from './contexts/SocketContext';
import { Toaster } from './components/ui/sonner';
import { ChatbotWidget } from './components/ui/ChatbotWidget';

// Lazy Loaded Auth Pages
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const PendingApproval = lazy(() => import('./pages/auth/PendingApproval'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));

// Lazy Loaded Dashboard Layout & Pages
const DashboardLayout = lazy(() => import('./components/layout/DashboardLayout'));
const Dashboard = lazy(() => import('./pages/dashboard/core/Dashboard'));
const Properties = lazy(() => import('./pages/dashboard/properties/Properties'));
const PropertyDetail = lazy(() => import('./pages/dashboard/properties/PropertyDetail'));
const PropertyForm = lazy(() => import('./pages/dashboard/properties/PropertyForm'));
const Tenants = lazy(() => import('./pages/dashboard/tenants/Tenants'));
const Transactions = lazy(() => import('./pages/dashboard/transactions/Transactions'));
const Verifications = lazy(() => import('./pages/dashboard/verifications/Verifications'));
const Analytics = lazy(() => import('./pages/dashboard/analytics/Analytics'));
const Communities = lazy(() => import('./pages/dashboard/communities/Communities'));
const Users = lazy(() => import('./pages/dashboard/users/Users'));
const AuditLogs = lazy(() => import('./pages/dashboard/auditlogs/AuditLogs'));
const Settings = lazy(() => import('./pages/dashboard/settings/Settings'));
const SuperAdminCompanies = lazy(() => import('./pages/dashboard/superadmin/SuperAdminCompanies'));
const SuperAdminBilling = lazy(() => import('./pages/dashboard/superadmin/SuperAdminBilling'));
const LeaseAgreement = lazy(() => import('./pages/dashboard/tenants/LeaseAgreement'));
const TenantRent = lazy(() => import('./pages/dashboard/tenants/TenantRent'));
const MaintenanceRequests = lazy(() => import('./pages/dashboard/communities/MaintenanceRequests'));
const Bookings = lazy(() => import('./pages/dashboard/bookings/Bookings'));

// Lazy Loaded Public Pages
const Home = lazy(() => import('./pages/public/Home'));
const LandlordLanding = lazy(() => import('./pages/public/LandlordLanding'));
const PublicPropertyView = lazy(() => import('./pages/public/PublicPropertyView'));
const PlatformSecurity = lazy(() => import('./pages/public/PlatformSecurity'));
const SuccessStories = lazy(() => import('./pages/public/SuccessStories'));
const HelpCenter = lazy(() => import('./pages/public/HelpCenter'));
const GetStarted = lazy(() => import('./pages/public/GetStarted'));
const PlatformPrivacy = lazy(() => import('./pages/public/PlatformPrivacy'));
const PublicProperties = lazy(() => import('./pages/public/PublicProperties'));
const TermsOfService = lazy(() => import('./pages/public/TermsOfService'));
const RefundPolicy = lazy(() => import('./pages/public/RefundPolicy'));
const CookiePolicy = lazy(() => import('./pages/public/CookiePolicy'));

import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { CookieConsentBanner } from './components/ui/CookieConsentBanner';

import { PageSkeleton } from './components/ui/SkeletonSuite';

// Fallback Loading Component with Modern Wireframe Skeleton
const PageLoading = () => <PageSkeleton />;

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) return <PageLoading />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.status === 'pending') return <Navigate to="/pending" replace />;

  return children;
};

// Pending Route Component
const PendingRoute = ({ children }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) return <PageLoading />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.status !== 'pending') return <Navigate to="/dashboard" replace />;

  return children;
};

// Public Route (redirect to dashboard if already logged in)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <PageLoading />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return children;
};

// Admin Route Component (Company Admin or Superadmin)
const AdminRoute = ({ children }) => {
  const { user, isAdmin, loading } = useAuth();
  const isSuper = user?.role === 'superadmin';

  if (loading) return null;
  if (!isAdmin && !isSuper) return <Navigate to="/dashboard" replace />;

  return children;
};

// SuperAdmin Only Route Component
const SuperAdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const isSuper = user?.role === 'superadmin';

  if (loading) return null;
  if (!isSuper) return <Navigate to="/dashboard" replace />;

  return children;
};

// Main App Router with Subdomain & Path Support
function AppRoutes() {
  const { isSubdomain, companyName } = useCompany();
  const location = useLocation();

  if (isSubdomain && location.pathname === '/') {
    return (
      <Routes>
        <Route path="/" element={<LandlordLanding />} />
      </Routes>
    );
  }

  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/success-stories" element={<SuccessStories />} />
        <Route path="/help-center" element={<HelpCenter />} />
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

        {/* Agency Custom URL Support */}
        <Route path="/c/:companyName" element={<LandlordLanding />} />
        <Route path="/company/:companyName" element={<LandlordLanding />} />
        <Route path="/agency/:companyName" element={<LandlordLanding />} />

        <Route path="/properties" element={<PublicProperties />} />
        <Route path="/properties/:id" element={<PublicPropertyView />} />
        <Route path="/get-started" element={<GetStarted />} />
        <Route path="/platform-security" element={<PlatformSecurity />} />
        <Route path="/security" element={<Navigate to="/platform-security" replace />} />
        <Route path="/privacy-policy" element={<PlatformPrivacy />} />
        <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
        <Route path="/platform-privacy" element={<Navigate to="/privacy-policy" replace />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/terms" element={<Navigate to="/terms-of-service" replace />} />
        <Route path="/refund-policy" element={<RefundPolicy />} />
        <Route path="/refunds" element={<Navigate to="/refund-policy" replace />} />
        <Route path="/cookie-policy" element={<CookiePolicy />} />
        <Route path="/cookies" element={<Navigate to="/cookie-policy" replace />} />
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
              <SuperAdminRoute>
                <AuditLogs />
              </SuperAdminRoute>
            }
          />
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

        {/* 404 Catch All */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <QueryProvider>
        <CompanyProvider>
          <AuthProvider>
            <SocketProvider>
              <CurrencyProvider>
                <ComparisonProvider>
                  <BrowserRouter>
                    <ErrorBoundary>
                      <AppRoutes />
                    </ErrorBoundary>
                    <CookieConsentBanner />
                    <Toaster position="top-right" richColors />
                    <ChatbotWidget />
                  </BrowserRouter>
                </ComparisonProvider>
              </CurrencyProvider>
            </SocketProvider>
          </AuthProvider>
        </CompanyProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}

export default App;
