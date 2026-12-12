import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCompany } from '../../contexts/CompanyContext';
import { notificationsAPI } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import {
  Buildings,
  House,
  Users,
  CurrencyDollar,
  ChartLine,
  ShieldCheck,
  Gear,
  SignOut,
  List,
  X,
  UserCircle,
  Bell,
  UsersThree,
  FileText,
  Handshake,
  CalendarBlank,
  Pulse,
} from '@phosphor-icons/react';
import { ThemeToggle } from '../ui/ThemeToggle';
import { BrandLogo } from '../ui/BrandLogo';
import PageTransition from '../ui/PageTransition';
import { ErrorBoundary } from '../ui/ErrorBoundary';

const DashboardLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAdmin, isAgent } = useAuth();
  const { company, isSubdomain } = useCompany();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const isSuper = user?.role === 'superadmin';

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000); // Poll every 30s
      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const res = await notificationsAPI.getAll();
      setNotifications(res.data);
      setUnreadCount(res.data.filter(n => n.status === 'unread').length);
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const agentNavigation = [
    { name: 'My Dashboard', href: '/dashboard', icon: House },
    { name: 'My Portfolio', href: '/dashboard/properties', icon: Buildings },
    { name: 'Stay Bookings', href: '/dashboard/bookings', icon: CalendarBlank },
    { name: 'My Tenants', href: '/dashboard/tenants', icon: Users },
    { name: 'My Income', href: '/dashboard/transactions', icon: CurrencyDollar },
    { name: 'Verification Requests', href: '/dashboard/verifications', icon: ShieldCheck },
    { name: 'My Analytics', href: '/dashboard/analytics', icon: ChartLine },
    { name: 'Communities', href: '/dashboard/communities', icon: Handshake },
  ];

  const adminNavigation = [
    { name: 'Global Dashboard', href: '/dashboard', icon: House },
    { name: 'Portfolio', href: '/dashboard/properties', icon: Buildings },
    { name: 'Stay Bookings', href: '/dashboard/bookings', icon: CalendarBlank },
    { name: 'Tenants', href: '/dashboard/tenants', icon: Users },
    { name: 'Transactions', href: '/dashboard/transactions', icon: CurrencyDollar },
    { name: 'Verifications', href: '/dashboard/verifications', icon: ShieldCheck },
    { name: 'Analytics', href: '/dashboard/analytics', icon: ChartLine },
    { name: 'Communities', href: '/dashboard/communities', icon: Handshake },
  ];
  
  const tenantNavigation = [
    { name: 'My Dashboard', href: '/dashboard', icon: House },
    { name: 'My Lease', href: '/dashboard/lease', icon: FileText },
    { name: 'Pay Rent', href: '/dashboard/rent', icon: CurrencyDollar },
    { name: 'Service Requests', href: '/dashboard/maintenance', icon: Handshake },
    { name: 'Account Settings', href: '/dashboard/settings', icon: Gear },
  ];

  const superAdminNavigation = [
    { name: 'System Hub', href: '/dashboard', icon: House },
    { name: 'Agencies', href: '/dashboard/companies', icon: Buildings },
    { name: 'Verifications', href: '/dashboard/verifications', icon: ShieldCheck },
    { name: 'Global Users', href: '/dashboard/users', icon: UsersThree },
    { name: 'System Logs & Monitoring', href: '/dashboard/audit-logs', icon: Pulse },
    { name: 'Billing Control', href: '/dashboard/billing', icon: CurrencyDollar },
    { name: 'Settings', href: '/dashboard/settings', icon: Gear },
  ];

  const systemNavigation = [
    { name: 'User Management', href: '/dashboard/users', icon: UsersThree },
    { name: 'Audit Logs', href: '/dashboard/audit-logs', icon: FileText },
    { name: 'Settings', href: '/dashboard/settings', icon: Gear },
  ];

  const currentNav = isSuper 
    ? superAdminNavigation
    : user?.role === 'admin' 
      ? adminNavigation 
      : user?.role === 'tenant' 
        ? tenantNavigation 
        : agentNavigation;

  const NavLink = ({ item }) => {
    const isActive = location.pathname === item.href ||
      (item.href !== '/dashboard' && location.pathname.startsWith(item.href));

    return (
      <Link
        to={item.href}
        className={`sidebar-item ${isActive ? 'active' : ''}`}
        onClick={() => setSidebarOpen(false)}
        data-testid={`nav-${item.name.toLowerCase().replace(' ', '-')}`}
      >
        <item.icon size={20} weight={isActive ? 'fill' : 'regular'} />
        <span>{item.name}</span>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-transparent relative">
      <div className="ambient-bg" />
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 z-50 h-full w-64 glass-sidebar transform transition-transform duration-200 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <BrandLogo 
                href="/dashboard"
                companyName={company?.name ? company.name.replace(/\b\w/g, l => l.toUpperCase()) : (user?.company_name || null)}
                logoUrl={company?.branding?.logo_url || user?.company_logo || null}
              />
            </div>
            <button
              className="lg:hidden text-text-secondary hover:text-text-primary"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={24} />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            <div className="mb-4">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider px-4 mb-2">Main</p>
              {currentNav.map((item) => (
                <NavLink key={item.name} item={item} />
              ))}
            </div>

            {isAdmin && !isSuper && (
              <div>
                <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider px-4 mb-2 mt-6">System Level</p>
                {systemNavigation.map((item) => (
                  <NavLink key={item.name} item={item} />
                ))}
              </div>
            )}
          </nav>

          {/* User info */}
          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary text-white">
                  {user?.name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text-primary truncate">{user?.name}</p>
                <p className="text-xs text-text-secondary capitalize">{user?.role}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="sticky top-0 z-30 glass-header">
          <div className="flex items-center justify-between px-4 py-3">
            <button
              className="lg:hidden text-text-secondary hover:text-text-primary"
              onClick={() => setSidebarOpen(true)}
              data-testid="mobile-menu-btn"
            >
              <List size={24} />
            </button>

            <div className="flex-1 lg:flex-none" />

            <div className="flex items-center gap-6">
              <ThemeToggle />
              
              {/* Role Badge */}
              <span className={`hidden sm:inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest ${isSuper ? 'bg-primary/10 border border-primary text-primary' :
                user?.role === 'admin' ? 'bg-surface-alt border border-primary/30 text-primary' :
                user?.role === 'agent' ? 'bg-surface-alt border border-success/30 text-success' :
                  'bg-surface-alt border border-border text-text-secondary'
                }`}>
                {(isAdmin || isSuper) && <ShieldCheck size={14} className="mr-1.5" />}
                {isSuper ? 'SUPERADMIN' : user?.role?.toUpperCase()}
              </span>


              {/* Notifications */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative h-10 w-10" data-testid="notifications-btn">
                    <Bell size={20} />
                    {unreadCount > 0 && (
                      <span className="absolute top-2 right-2 w-2 h-2 bg-danger rounded-full border border-background shadow-sm animate-pulse" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 p-0 shadow-lg border-border">
                  <div className="p-4 border-b border-border bg-surface-alt flex items-center justify-between">
                    <h3 className="text-sm font-bold text-text-primary">Notifications</h3>
                    {unreadCount > 0 && <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">{unreadCount} New</span>}
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center">
                        <Bell size={32} className="mx-auto text-text-secondary opacity-20 mb-2" />
                        <p className="text-sm text-text-secondary">No notifications yet</p>
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div 
                          key={notif.notification_id} 
                          className={`p-4 border-b border-border transition-colors hover:bg-surface-alt cursor-pointer ${notif.status === 'unread' ? 'bg-primary/5' : ''}`}
                          onClick={() => {
                            if (notif.type === 'payment_request') navigate('/dashboard/rent');
                            handleMarkAsRead(notif.notification_id);
                          }}
                        >
                          <div className="flex gap-3">
                            <div className={`mt-0.5 rounded-full p-2 ${notif.type === 'payment_request' ? 'bg-primary/10 text-primary' : 'bg-success/10 text-success'}`}>
                              {notif.type === 'payment_request' ? <CurrencyDollar size={16} weight="bold" /> : <ShieldCheck size={16} />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-text-primary truncate">{notif.title}</p>
                              <p className="text-xs text-text-secondary mt-0.5 line-clamp-2">{notif.message}</p>
                              <p className="text-[10px] text-text-secondary mt-2 font-medium">
                                {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            {notif.status === 'unread' && (
                              <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5" />
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  {notifications.length > 0 && (
                    <div className="p-2 bg-surface-alt border-t border-border">
                      <Button variant="ghost" className="w-full h-8 text-xs text-text-secondary hover:text-primary">
                        View All Activity
                      </Button>
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>


              {/* User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 p-1 pr-3 rounded-full hover:bg-surface-alt" data-testid="user-menu-btn">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary text-white text-sm">
                        {user?.name?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:block text-sm font-medium text-text-primary">{user?.name}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div>
                      <p className="font-medium">{user?.name}</p>
                      <p className="text-xs text-text-secondary">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/dashboard/profile')}>
                    <UserCircle size={16} className="mr-2" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/dashboard/settings')}>
                    <Gear size={16} className="mr-2" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-danger" data-testid="logout-btn">
                    <SignOut size={16} className="mr-2" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <ErrorBoundary>
            <PageTransition>
              <Outlet />
            </PageTransition>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
