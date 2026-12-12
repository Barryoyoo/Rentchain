import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { propertiesAPI, analyticsAPI, tenantsAPI, transactionsAPI } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer
} from 'recharts';
import {
  ArrowLeft, MapPin, Bed, Bathtub, Ruler, Buildings, ShieldCheck, Clock, Warning, Users, Receipt, Record, Scroll, FilePdf
} from '@phosphor-icons/react';
import { generateReceiptPDF } from '../../../utils/receiptGenerator';
import { toast } from 'sonner';
import { Dot } from 'lucide-react';

const PropertyDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);

  const [property, setProperty] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    fetchPropertyDetails();
  }, [id]);

  const fetchPropertyDetails = async () => {
    try {
      setLoading(true);

      const [propRes, anaRes, tenRes, txnRes] = await Promise.all([
        propertiesAPI.getById(id).catch(() => ({ data: null })),
        analyticsAPI.getPropertyAnalytics(id).catch(() => ({ data: null })),
        tenantsAPI.getAll({ property_id: id }).catch(() => ({ data: [] })),
        transactionsAPI.getAll({ property_id: id }).catch(() => ({ data: [] }))
      ]);

      if (!propRes.data) {
        toast.error('Property not found');
        navigate('/dashboard/properties');
        return;
      }

      setProperty(propRes.data);
      setAnalytics(anaRes.data);
      setTenants(tenRes.data);
      setTransactions(txnRes.data);
    } catch (err) {
      toast.error('Failed to load property details');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getVerificationBadge = (status) => {
    switch (status) {
      case 'verified':
        return <span className="badge-success flex items-center gap-1 w-fit"><ShieldCheck size={14} weight="fill" /> Verified</span>;
      case 'pending':
        return <span className="badge-warning flex items-center gap-1 w-fit"><Clock size={14} /> Pending Verification</span>;
      case 'rejected':
        return <span className="badge-danger flex items-center gap-1 w-fit"><Warning size={14} /> Verification Rejected</span>;
      default:
        return <span className="badge-neutral w-fit">Unverified</span>;
    }
  };

  const handleDownloadReceipt = (txn) => {
    generateReceiptPDF({
      type: 'OFFICIAL PAYMENT RECEIPT',
      receiptNumber: txn.receipt_number || `TN-TXN-${txn.transaction_id.slice(-6)}`,
      date: new Date(txn.created_at).toLocaleDateString(),
      billedTo: txn.tenant_name || 'Valued Tenant',
      billedBy: property.title || 'Tenna Managed Property',
      amount: txn.amount,
      items: (txn.breakdown || []).length > 0 
        ? txn.breakdown.map(b => ({ description: b.type.replace('_', ' ').toUpperCase(), amount: b.amount }))
        : [{ description: txn.transaction_type.toUpperCase(), amount: txn.amount }],
      status: txn.status === 'completed' ? 'PAID' : 'PENDING'
    });
    toast.success('Receipt generated');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!property) return null;

  return (
    <div className="space-y-6 fade-in" data-testid="property-detail-page">
      {/* Header / Back */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate('/dashboard/properties')} className="px-3">
          <ArrowLeft size={20} />
        </Button>
        <div>
          <h1 className="text-2xl font-heading font-bold text-text-primary">{property.title}</h1>
          <p className="text-text-secondary mt-1 flex items-center gap-1">
            <MapPin size={16} /> {property.location}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Main Info Card */}
          <Card className="overflow-hidden">
            <div className="relative h-64 bg-surface-alt">
              {property.images?.[0] ? (
                <img
                  src={property.images[0]}
                  alt={property.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-text-secondary">
                  <Buildings size={64} />
                  <span className="mt-2 text-sm">No Image Available</span>
                </div>
              )}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                {getVerificationBadge(property.verification_status)}
                {isAdmin && property.verification_status === 'pending' && (
                  <Button
                    size="sm"
                    className="bg-primary hover:bg-primary-hover text-white shadow-lg"
                    onClick={() => navigate('/dashboard/verifications?status=pending')}
                  >
                    <ShieldCheck size={16} className="mr-1" /> Verify Now
                  </Button>
                )}
              </div>
            </div>
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs text-text-secondary uppercase tracking-wider mb-1">Monthly Rent</p>
                  <p className="text-3xl font-heading font-bold text-primary">{formatCurrency(property.price)}</p>
                </div>
                <div className="px-4 py-2 bg-surface-alt rounded-lg flex items-center gap-2">
                  <Record size={16} className={property.status === 'available' ? 'text-green-500' : 'text-orange-500'} weight="fill" />
                  <span className="font-medium capitalize">{property.status}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-6 border-y border-border">
                {property.bedrooms && (
                  <div className="flex flex-col items-center text-center">
                    <Bed size={24} className="text-text-secondary mb-2" />
                    <span className="font-medium text-lg capitalize">{property.bedrooms}</span>
                    <span className="text-xs text-text-secondary">
                      {property.bedrooms === 'bedsitter' ? 'Unit' : 'Bedrooms'}
                    </span>
                  </div>
                )}
                {property.bathrooms && (
                  <div className="flex flex-col items-center text-center">
                    <Bathtub size={24} className="text-text-secondary mb-2" />
                    <span className="font-medium text-lg">{property.bathrooms}</span>
                    <span className="text-xs text-text-secondary">Bathrooms</span>
                  </div>
                )}
                {property.size_sqft && (
                  <div className="flex flex-col items-center text-center">
                    <Ruler size={24} className="text-text-secondary mb-2" />
                    <span className="font-medium text-lg">{property.size_sqft.toLocaleString()}</span>
                    <span className="text-xs text-text-secondary">Sq Ft</span>
                  </div>
                )}
                <div className="flex flex-col items-center text-center">
                  <Buildings size={24} className="text-text-secondary mb-2" />
                  <span className="font-medium text-lg capitalize">{property.property_type}</span>
                  <span className="text-xs text-text-secondary">Type</span>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="font-heading font-bold mb-2">Description</h3>
                <p className="text-text-secondary text-sm leading-relaxed">{property.description || 'No description provided.'}</p>
              </div>

              {property.amenities?.length > 0 && (
                <div className="mt-6 pt-6 border-t border-border">
                  <h3 className="font-heading font-bold mb-3">Amenities</h3>
                  <div className="flex flex-wrap gap-2">
                    {property.amenities.map((amenity, i) => (
                      <span key={i} className="px-3 py-1 bg-surface-alt text-text-secondary rounded-full text-xs font-medium capitalize">
                        {amenity.replace('_', ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Charges & Custom Terms (The "Dataspaces") */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2"><Receipt size={20} /> Monthly Charges</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  <div className="flex justify-between p-4">
                    <span className="text-sm font-medium">Base Rent</span>
                    <span className="text-sm font-bold text-primary">{formatCurrency(property.price)}</span>
                  </div>
                  {Object.entries(property.default_charges || {}).map(([charge, amount]) => (
                    amount > 0 && (
                      <div key={charge} className="flex justify-between p-4">
                        <span className="text-sm text-text-secondary capitalize">{charge.replace('_', ' ')}</span>
                        <span className="text-sm font-medium">{formatCurrency(amount)}</span>
                      </div>
                    )
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2"><Scroll size={20} /> Contract Terms</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!property.custom_value_properties || property.custom_value_properties.length === 0 ? (
                  <p className="text-sm text-text-secondary italic text-center py-4">No custom terms added.</p>
                ) : (
                  property.custom_value_properties.map((term, i) => (
                    <div key={i} className="p-3 bg-surface-alt rounded border-l-4 border-primary/40">
                      <p className="text-[10px] uppercase font-bold text-text-secondary tracking-wider mb-1">{term.condition}</p>
                      <p className="text-sm font-medium text-text-primary">{term.value}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
          {/* Units / Rooms Section */}
          {property.rooms && property.rooms.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg flex items-center gap-2"><Buildings size={20} /> Unit Status Directory</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {property.rooms.map((room, idx) => {
                    const isOccupied = room.status === 'occupied';
                    const tenant = tenants.find(t => t.tenant_id === room.tenant_id);
                    return (
                      <div key={idx} className={`p-3 rounded-lg border flex flex-col justify-between ${isOccupied ? 'bg-orange-50 border-orange-200' : 'bg-green-50 border-green-200'}`}>
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex flex-col">
                            <span className="font-bold text-sm tracking-wide">{room.room_name || room.room_number}</span>
                            {room.room_name && <span className="text-[9px] text-text-secondary font-bold opacity-60">#{room.room_number}</span>}
                          </div>
                          <span className={`text-[10px] uppercase tracking-wider px-2 py-1 rounded-full font-semibold ${isOccupied ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}`}>
                            {room.status}
                          </span>
                        </div>
                        {isOccupied && tenant ? (
                          <div className="flex items-center gap-1 text-xs text-orange-800 font-medium mt-1">
                            <Users size={12} /> <span className="truncate">{tenant.name}</span>
                          </div>
                        ) : (
                          <p className="text-xs text-green-700 mt-1">Available to rent</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tenants Section */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg flex items-center gap-2"><Users size={20} /> Current Tenants</CardTitle>
            </CardHeader>
            <CardContent>
              {tenants.length === 0 ? (
                <p className="text-sm text-text-secondary italic">No active tenants for this property.</p>
              ) : (
                <div className="space-y-4">
                  {tenants.map(t => (
                    <div key={t.tenant_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-surface-alt rounded-lg border border-border gap-4">
                      <div>
                        <p className="font-medium">{t.name}</p>
                        <p className="text-xs text-text-secondary flex items-center gap-0.5">{t.email}<Dot size={12} />{t.phone_number}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-primary">Score: {t.screening_score}/100</p>
                        <p className="text-xs text-text-secondary tracking-wider uppercase">Lease active</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Analytics & Transactions */}
        <div className="space-y-6">
          {/* Analytics Summary */}
          {analytics && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Property Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
                    <p className="text-xs text-text-secondary mb-1">Rental Yield</p>
                    <p className="text-xl font-bold text-primary">{analytics.rental_yield}%</p>
                  </div>
                  <div className="p-4 bg-surface-alt rounded-lg border border-border">
                    <p className="text-xs text-text-secondary mb-1">Demand Index</p>
                    <p className="text-xl font-bold">{analytics.demand_index}/100</p>
                  </div>
                </div>

                <h4 className="text-xs uppercase tracking-wider text-text-secondary mb-4 font-semibold">Projected Value Trend</h4>
                <div className="h-[200px] w-full min-w-0" style={{ minHeight: 200 }}>
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={190}>
                    <LineChart data={analytics.price_trend || []} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                      <XAxis dataKey="month" fontSize={10} axisLine={false} tickLine={false} />
                      <YAxis fontSize={10} axisLine={false} tickLine={false} tickFormatter={(v) => `K ${(v / 1000).toFixed(0)}`} />
                      <RechartsTooltip
                        formatter={(value) => formatCurrency(value)}
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      />
                      <Line type="monotone" dataKey="price" stroke="#0033cc" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Transactions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2"><Receipt size={20} /> Recent Payments</CardTitle>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <p className="text-sm text-text-secondary italic">No transactions recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {transactions.slice(0, 5).map(txn => (
                    <div key={txn.transaction_id} className="group relative flex items-center justify-between p-3 rounded-lg border border-border bg-surface-alt hover:border-primary/30 transition-all">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full \${txn.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                          <Receipt size={16} />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{formatCurrency(txn.amount)}</p>
                          <p className="text-xs text-text-secondary capitalize">{txn.transaction_type.replace('_', ' ')}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] text-text-secondary">
                          {new Date(txn.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleDownloadReceipt(txn)}
                        >
                          <FilePdf size={18} />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {transactions.length > 5 && (
                <Button variant="ghost" className="w-full mt-4 text-primary" onClick={() => navigate('/dashboard/transactions')}>
                  View All Transactions
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PropertyDetail;
