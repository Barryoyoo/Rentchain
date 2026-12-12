import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { analyticsAPI, propertiesAPI } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import {
  ChartLine,
  TrendUp,
  TrendDown,
  Buildings,
  CurrencyDollar,
  ChartBar,
} from '@phosphor-icons/react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';

const Analytics = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState('');
  const [propertyAnalytics, setPropertyAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedProperty) {
      fetchPropertyAnalytics(selectedProperty);
    }
  }, [selectedProperty]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [dashboardRes, propertiesRes] = await Promise.all([
        analyticsAPI.getDashboard(),
        propertiesAPI.getAll(),
      ]);
      setDashboardData(dashboardRes.data);
      setProperties(propertiesRes.data);
      if (propertiesRes.data.length > 0) {
        setSelectedProperty(propertiesRes.data[0].property_id);
      }
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPropertyAnalytics = async (propertyId) => {
    try {
      const response = await analyticsAPI.getPropertyAnalytics(propertyId);
      setPropertyAnalytics(response.data);
    } catch (err) {
      console.error('Failed to load property analytics:', err);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const COLORS = ['#1C3F35', '#4A6B53', '#CC5543', '#D99330', '#2A5B4D'];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const overview = dashboardData?.overview || {};
  const propertyDistribution = dashboardData?.property_distribution || [];
  const monthlyRevenue = dashboardData?.monthly_revenue || [];

  return (
    <div className="space-y-6 fade-in" data-testid="analytics-page">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-heading font-bold text-text-primary">Analytics</h1>
        <p className="text-text-secondary mt-1">Market insights and performance metrics</p>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card data-testid="stat-total-revenue">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-text-secondary">Total Revenue</p>
                <p className="text-2xl font-heading font-bold text-text-primary mt-1">
                  {formatCurrency(overview.total_revenue || 0)}
                </p>
              </div>
              <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                <CurrencyDollar size={24} className="text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="stat-total-properties">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-text-secondary">Properties</p>
                <p className="text-2xl font-heading font-bold text-text-primary mt-1">
                  {overview.total_properties || 0}
                </p>
                <p className="text-xs text-success mt-1">
                  {overview.verified_properties || 0} verified
                </p>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                <Buildings size={24} className="text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="stat-total-tenants">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-text-secondary">Active Tenants</p>
                <p className="text-2xl font-heading font-bold text-text-primary mt-1">
                  {overview.total_tenants || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                <ChartBar size={24} className="text-accent" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="stat-total-transactions">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-text-secondary">Transactions</p>
                <p className="text-2xl font-heading font-bold text-text-primary mt-1">
                  {overview.total_transactions || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center">
                <ChartLine size={24} className="text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Trend */}
        <Card data-testid="revenue-trend-chart">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyRevenue.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={monthlyRevenue}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1C3F35" stopOpacity={0.1} />
                      <stop offset="95%" stopColor="#1C3F35" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v) => `${v / 1000}K`} />
                  <Tooltip
                    formatter={(value) => formatCurrency(value)}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--card-foreground))' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#1C3F35"
                    strokeWidth={2}
                    fill="url(#colorRevenue)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-text-secondary">
                No revenue data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Property Distribution */}
        <Card data-testid="property-distribution-chart">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Property Type Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {propertyDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={propertyDistribution}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="count"
                    nameKey="type"
                    label={({ type, percent }) => `${type} ${(percent * 100).toFixed(0)}%`}
                  >
                    {propertyDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-text-secondary">
                No property data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Property-Specific Analytics */}
      <Card data-testid="property-analytics">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-heading">Property Analytics</CardTitle>
          <Select value={selectedProperty} onValueChange={setSelectedProperty}>
            <SelectTrigger className="w-64" data-testid="property-analytics-select">
              <SelectValue placeholder="Select property" />
            </SelectTrigger>
            <SelectContent>
              {properties.map(prop => (
                <SelectItem key={prop.property_id} value={prop.property_id}>
                  {prop.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {propertyAnalytics ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Rental Yield */}
              <div className="p-4 bg-surface-alt rounded-lg">
                <p className="text-sm text-text-secondary">Rental Yield</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-3xl font-heading font-bold text-text-primary">
                    {propertyAnalytics.rental_yield}%
                  </span>
                  {propertyAnalytics.rental_yield > 5 ? (
                    <TrendUp size={20} className="text-success" />
                  ) : (
                    <TrendDown size={20} className="text-danger" />
                  )}
                </div>
                <p className="text-xs text-text-secondary mt-1">Annual return on investment</p>
              </div>

              {/* Demand Index */}
              <div className="p-4 bg-surface-alt rounded-lg">
                <p className="text-sm text-text-secondary">Demand Index</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-3xl font-heading font-bold text-text-primary">
                    {propertyAnalytics.demand_index}
                  </span>
                  <span className="text-sm text-text-secondary">/ 100</span>
                </div>
                <div className="w-full bg-border rounded-full h-2 mt-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all"
                    style={{ width: `${propertyAnalytics.demand_index}%` }}
                  />
                </div>
              </div>

              {/* Total Revenue */}
              <div className="p-4 bg-surface-alt rounded-lg">
                <p className="text-sm text-text-secondary">Total Revenue</p>
                <p className="text-3xl font-heading font-bold text-text-primary mt-2">
                  {formatCurrency(propertyAnalytics.total_revenue || 0)}
                </p>
                <p className="text-xs text-text-secondary mt-1">
                  {propertyAnalytics.transaction_count || 0} transactions
                </p>
              </div>

              {/* Price Trend Chart */}
              <div className="md:col-span-3">
                <p className="text-sm font-medium text-text-primary mb-4">Price Trend (6 months)</p>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={propertyAnalytics.price_trend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                    <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v) => `${v / 1000}K`} />
                    <Tooltip
                      formatter={(value) => formatCurrency(value)}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--card-foreground))' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke="#1C3F35"
                      strokeWidth={2}
                      dot={{ fill: '#1C3F35' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-text-secondary">
              Select a property to view analytics
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Analytics;
