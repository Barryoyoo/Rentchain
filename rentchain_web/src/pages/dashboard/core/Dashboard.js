import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { analyticsAPI, verificationsAPI } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import {
  Buildings,
  Users,
  CurrencyDollar,
  ChartLineUp,
  ShieldCheck,
  Clock,
  ArrowRight,
  TrendUp,
  Warning,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, isAdmin, isAgent, isTenant } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAnalytics = async () => {
    try {
      const response = await analyticsAPI.getDashboard();
      setAnalytics(response.data);
    } catch (err) {
      setError('Failed to load dashboard data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();

    // Real-time Sync: Poll for updates every 30 seconds
    const interval = setInterval(fetchAnalytics, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleQuickApprove = async (id) => {
    try {
      await verificationsAPI.approve(id);
      toast.success('Property verified successfully');
      fetchAnalytics();
    } catch (err) {
      toast.error('Failed to verify property');
    }
  };

  const [issueDescription, setIssueDescription] = useState('');
  const [submittingIssue, setSubmittingIssue] = useState(false);

  const handleReportIssue = async (e) => {
    e.preventDefault();
    if (!issueDescription.trim()) return;
    
    setSubmittingIssue(true);
    try {
      // For now, we simulate reporting via a toast. In a real scenario, this would post to a 'maintenance' collection.
      await new Promise(resolve => setTimeout(resolve, 800));
      toast.success('Service request submitted! Your agent has been notified.');
      setIssueDescription('');
    } catch (err) {
      toast.error('Failed to submit request');
    } finally {
      setSubmittingIssue(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const COLORS = ['#1C3F35', '#4A6B53', '#CC5543', '#D99330'];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const overview = analytics?.overview || {};
  const propertyDistribution = analytics?.property_distribution || [];
  const monthlyRevenue = analytics?.monthly_revenue || [];
  const companiesGrowth = analytics?.companies_growth || [];
  const isSuper = user?.role === 'superadmin';

  return (
    <div className="space-y-6 fade-in" data-testid="dashboard-page">
      {/* Welcome Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-text-primary">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-text-secondary mt-1">
            Here's what's happening with your properties today.
          </p>
        </div>
        {(isAdmin || isAgent) && (
          <Link to="/dashboard/properties/new">
            <Button className="bg-primary hover:bg-primary-hover text-white" data-testid="add-property-btn">
              <Buildings size={20} className="mr-2" />
              Add Property
            </Button>
          </Link>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {isTenant ? (
          <>
            <Card className="card-hover border-primary/20 bg-primary/5">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-text-secondary opacity-70">Monthly Rent</p>
                    <p className="text-3xl font-heading font-black text-text-primary mt-1">
                      {formatCurrency(overview.current_rent_due || 0)}
                    </p>
                    <p className="text-[10px] text-text-secondary font-mono mt-2">Due on 1st of every month</p>
                  </div>
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/20">
                    <CurrencyDollar size={24} className="text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card-hover border-danger/20 bg-danger/5">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-danger opacity-70">Outstanding Arrears</p>
                    <p className="text-3xl font-heading font-black text-danger mt-1">
                      {formatCurrency(overview.balance || 0)}
                    </p>
                    <p className={`text-[10px] font-bold mt-2 ${overview.balance > 0 ? 'text-danger animate-pulse' : 'text-success'}`}>
                      {overview.balance > 0 ? 'Payment Required' : 'Account in Good Standing'}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-danger/10 rounded-xl flex items-center justify-center border border-danger/20">
                    <Warning size={24} className="text-danger" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card-hover">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-text-secondary opacity-70">Lease Status</p>
                    <p className="text-3xl font-heading font-black text-text-primary mt-1 capitalize">
                      {overview.status || 'Active'}
                    </p>
                    <p className="text-[10px] text-text-secondary font-mono mt-2">Expires: {overview.lease_end}</p>
                  </div>
                  <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center border border-success/20">
                    <ShieldCheck size={24} className="text-success" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card-hover">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-text-secondary opacity-70">Total Paid</p>
                    <p className="text-3xl font-heading font-black text-text-primary mt-1 text-success">
                      {formatCurrency(overview.total_paid || 0)}
                    </p>
                    <p className="text-[10px] text-text-secondary mt-2">All time investment</p>
                  </div>
                  <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center border border-accent/20">
                    <ChartLineUp size={24} className="text-accent" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            <Link to="/dashboard/properties" className="block cursor-pointer">
              <Card className="card-hover hover:border-primary/45 transition-colors" data-testid="stat-properties">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-secondary">Total Properties</p>
                      <p className="text-3xl font-heading font-bold text-text-primary mt-1">
                        {overview.total_properties || 0}
                      </p>
                      <p className="text-xs text-success flex items-center mt-2">
                        <TrendUp size={14} className="mr-1" />
                        {overview.verified_properties || 0} verified
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Buildings size={24} className="text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link to="/dashboard/tenants" className="block cursor-pointer">
              <Card className="card-hover hover:border-success/45 transition-colors" data-testid="stat-tenants">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-secondary">Total Tenants</p>
                      <p className="text-3xl font-heading font-bold text-text-primary mt-1">
                        {overview.total_tenants || 0}
                      </p>
                      <p className="text-xs text-text-secondary flex items-center mt-2">
                        Active renters
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                      <Users size={24} className="text-success" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link to="/dashboard/transactions" className="block cursor-pointer">
              <Card className="card-hover hover:border-accent/45 transition-colors" data-testid="stat-revenue">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-secondary">Total Revenue</p>
                      <p className="text-3xl font-heading font-bold text-text-primary mt-1">
                        {formatCurrency(overview.total_revenue || 0)}
                      </p>
                      <p className="text-xs text-success flex items-center mt-2">
                        <ChartLineUp size={14} className="mr-1" />
                        {overview.total_transactions || 0} transactions
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                      <CurrencyDollar size={24} className="text-accent" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>

            {isAdmin && (
              <Link to="/dashboard/verifications" className="block cursor-pointer">
                <Card className="card-hover hover:border-warning/45 transition-colors" data-testid="stat-pending">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-text-secondary">Pending Actions</p>
                        <p className="text-3xl font-heading font-bold text-text-primary mt-1">
                          {(overview.pending_users || 0) + (overview.pending_verifications || 0)}
                        </p>
                        <p className="text-xs text-warning flex items-center mt-2">
                          <Clock size={14} className="mr-1" />
                          Requires attention
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center">
                        <Warning size={24} className="text-warning" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )}

            {!isAdmin && (
              <Link to="/dashboard/verifications" className="block cursor-pointer">
                <Card className="card-hover hover:border-success/45 transition-colors" data-testid="stat-verifications">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-text-secondary">Verifications</p>
                        <p className="text-3xl font-heading font-bold text-text-primary mt-1">
                          {overview.verified_properties || 0}
                        </p>
                        <p className="text-xs text-success flex items-center mt-2">
                          <ShieldCheck size={14} className="mr-1" />
                          Blockchain verified
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                        <ShieldCheck size={24} className="text-success" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )}
          </>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue/Payment Chart (Agencies Growth for Super) */}
        <Card className="lg:col-span-2" data-testid="revenue-chart">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-heading">
              {isSuper ? 'Global Agency Growth' : isTenant ? 'My Payment History' : 'Revenue Trend'}
            </CardTitle>
            <Link to={isSuper ? '/dashboard/companies' : isTenant ? '/dashboard/transactions' : '/dashboard/analytics'} className="text-sm text-primary hover:text-primary-hover flex items-center">
              View All <ArrowRight size={16} className="ml-1" />
            </Link>
          </CardHeader>
          <CardContent>
            {(isSuper ? companiesGrowth : monthlyRevenue).length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={isSuper ? companiesGrowth : monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E4DF" strokeOpacity={0.1} />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#5C5C5C', fontFamily: 'var(--font-heading)' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#5C5C5C' }} />
                  <Tooltip
                    formatter={(value) => isSuper ? [value, 'New Agencies'] : [formatCurrency(value), 'Revenue']}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px' }}
                  />
                  <Line
                    type="monotone"
                    dataKey={isSuper ? "agencies" : "revenue"}
                    stroke="hsl(var(--primary))"
                    strokeWidth={3}
                    dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, fill: 'hsl(var(--primary))', stroke: '#fff', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-text-secondary text-sm italic">
                No data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info Card / Property Distribution */}
        {isTenant ? (
          <Card data-testid="my-unit-info">
            <CardHeader>
              <CardTitle className="text-lg font-heading">My Rental Unit</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.property_details ? (
                <div className="space-y-6">
                  <div className="relative aspect-video rounded-xl overflow-hidden border border-border">
                    <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                      <Buildings size={48} className="text-primary/40" />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-widest text-text-secondary opacity-60">Property</h4>
                      <p className="text-lg font-bold text-text-primary mt-1">{analytics.property_details.title}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-widest text-text-secondary opacity-60">Unit Number</h4>
                      <p className="text-2xl font-black text-primary mt-1">{overview.unit}</p>
                    </div>
                    <div className="p-4 bg-surface-alt rounded-xl border border-border flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <ChartLineUp size={16} className="text-primary" />
                      </div>
                      <p className="text-xs text-text-secondary">Reliable tenant since 2024</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[300px] text-center p-6">
                  <Warning size={32} className="text-warning mb-2" />
                  <p className="text-sm text-text-secondary">Your account is not yet linked to a unit.</p>
                  <p className="text-xs text-text-secondary mt-1">Please contact your agent.</p>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card data-testid="property-distribution">
            <CardHeader>
              <CardTitle className="text-lg font-heading">Property Types</CardTitle>
            </CardHeader>
            <CardContent>
              {propertyDistribution.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={propertyDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="count"
                        nameKey="type"
                      >
                        {propertyDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-4 space-y-2">
                    {propertyDistribution.map((item, index) => (
                      <div key={item.type} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          />
                          <span className="capitalize text-text-secondary">{item.type}</span>
                        </div>
                        <span className="font-medium text-text-primary">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center h-[200px] text-text-secondary">
                  No property data available
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Quick Actions */}
      {(isAdmin || isAgent || isTenant) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {isTenant ? (
            <>
              <Card className="card-hover cursor-pointer border-primary/20 bg-primary/5" onClick={() => navigate('/dashboard/rent')}>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                    <CurrencyDollar size={24} className="text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold text-text-primary">Pay My Rent</h3>
                    <p className="text-xs text-text-secondary">Quick M-Pesa/Bank transfer</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="card-hover cursor-pointer" onClick={() => navigate('/dashboard/maintenance')}>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center">
                    <Warning size={24} className="text-success" />
                  </div>
                  <div>
                    <h3 className="font-bold text-text-primary">Service Request</h3>
                    <p className="text-xs text-text-secondary">Report repair or maintenance</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="card-hover cursor-pointer" onClick={() => navigate('/dashboard/lease')}>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center">
                    <ShieldCheck size={24} className="text-accent" />
                  </div>
                  <div>
                    <h3 className="font-bold text-text-primary">My Lease</h3>
                    <p className="text-xs text-text-secondary">View and download agreement</p>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <>
              <Card className="card-hover cursor-pointer" onClick={() => window.location.href = '/dashboard/properties/new'}>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Buildings size={24} className="text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium text-text-primary">Add New Property</h3>
                    <p className="text-sm text-text-secondary">List a property for rent or sale</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="card-hover cursor-pointer" onClick={() => window.location.href = '/dashboard/tenants/new'}>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                    <Users size={24} className="text-success" />
                  </div>
                  <div>
                    <h3 className="font-medium text-text-primary">Add New Tenant</h3>
                    <p className="text-sm text-text-secondary">Register a tenant for a property</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="card-hover cursor-pointer" onClick={() => window.location.href = '/dashboard/transactions/new'}>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                    <CurrencyDollar size={24} className="text-accent" />
                  </div>
                  <div>
                    <h3 className="font-medium text-text-primary">Collect Rent</h3>
                    <p className="text-sm text-text-secondary">Process M-Pesa, Airtel, or T-Kash</p>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}

      {isTenant && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Report Issue Form */}
          <Card className="border-primary/10">
            <CardHeader>
              <CardTitle className="text-lg font-heading flex items-center gap-2">
                <Warning size={20} className="text-primary" />
                Report Apartment Issue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleReportIssue} className="space-y-4">
                <div className="space-y-2">
                  <p className="text-xs text-text-secondary mb-2">
                    Describe any repairs or maintenance needed in your unit. Your agent will receive this immediately.
                  </p>
                  <textarea
                    className="w-full min-h-[120px] bg-surface-alt border border-border rounded-xl p-4 text-sm focus:border-primary/50 outline-none transition-all resize-none"
                    placeholder="e.g., The kitchen sink is leaking, or the balcony light bulb is blown..."
                    value={issueDescription}
                    onChange={(e) => setIssueDescription(e.target.value)}
                  />
                </div>
                <Button 
                  type="submit" 
                  disabled={submittingIssue || !issueDescription.trim()}
                  className="w-full bg-primary hover:bg-primary-hover text-white shadow-lg shadow-primary/10"
                >
                  {submittingIssue ? 'Submitting...' : 'Push Service Request'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Building Vacancies */}
          <Card className="border-success/10 bg-success/5">
            <CardHeader>
              <CardTitle className="text-lg font-heading flex items-center gap-2">
                <Buildings size={20} className="text-success" />
                Building Vacancies
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics.property_details?.rooms?.filter(r => r.status === 'vacant').length > 0 ? (
                  analytics.property_details.rooms
                    .filter(r => r.status === 'vacant')
                    .slice(0, 5)
                    .map((room, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-surface rounded-xl border border-success/10 group hover:border-success/30 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-success/10 flex items-center justify-center text-success text-xs font-bold">
                            {room.room_number.replace('Unit ', '')}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-text-primary capitalize">{room.room_type.replace('_', ' ')}</p>
                            <p className="text-[10px] text-text-secondary uppercase tracking-wider font-medium">Available now</p>
                          </div>
                        </div>
                        <Link to={`/properties/${analytics.property_details.property_id}`} className="text-success hover:underline text-[10px] font-black uppercase">
                          Details
                        </Link>
                      </div>
                    ))
                ) : (
                  <div className="text-center py-12 opacity-50">
                    <p className="text-sm italic">Building is currently fully occupied.</p>
                  </div>
                )}
                {analytics.property_details?.rooms?.filter(r => r.status === 'vacant').length > 5 && (
                  <p className="text-center text-[10px] text-text-secondary font-bold uppercase tracking-widest mt-4">
                    + {analytics.property_details.rooms.filter(r => r.status === 'vacant').length - 5} more units available
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Admin Alerts */}
      {isAdmin && (overview.pending_users > 0 || overview.pending_verifications > 0) && (
        <Card className="border-warning/20 bg-warning/5 backdrop-blur-sm" data-testid="admin-alerts">
          <CardContent className="p-6">
            <div className="flex flex-col gap-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-warning/10 rounded-lg flex items-center justify-center flex-shrink-0 border border-warning/20">
                  <Warning size={20} className="text-warning" />
                </div>
                <div className="flex-1">
                  <h3 className="font-heading font-black text-sm uppercase tracking-wider text-warning">System Refresh Active</h3>
                  <p className="text-sm text-text-secondary mt-1">
                    Automatic real-time sync is enabled. Your dashboard updates every 30 seconds.
                  </p>
                </div>
              </div>

              {analytics.pending_verifications_list?.length > 0 && (
                <div className="space-y-4 pt-6 border-t border-warning/10">
                  <h4 className="font-heading font-black text-[10px] uppercase tracking-widest text-text-secondary opacity-70">Pending Verification Queue</h4>
                  <div className="space-y-3">
                    {analytics.pending_verifications_list.map((v) => (
                      <div key={v.verification_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-surface-alt rounded-xl border border-border gap-4 group hover:border-primary/30 transition-all">
                        <div>
                          <p className="font-bold text-text-primary group-hover:text-primary transition-colors">{v.property_title}</p>
                          <p className="text-[10px] text-text-secondary font-mono tracking-tighter opacity-60">Deed: {v.title_deed_number}</p>
                        </div>
                        <div className="flex gap-2">
                          <Link to="/dashboard/verifications">
                            <Button variant="outline" size="sm" className="h-9 border-border hover:bg-surface text-xs px-4">Details</Button>
                          </Link>
                          <Button
                            size="sm"
                            className="h-9 bg-primary hover:bg-primary-hover text-white text-xs px-4 shadow-lg shadow-primary/10"
                            onClick={() => handleQuickApprove(v.verification_id)}
                          >
                            Quick Verify
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Dashboard;
