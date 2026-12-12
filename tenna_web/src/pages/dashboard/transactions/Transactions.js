import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { transactionsAPI, propertiesAPI, tenantsAPI } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Checkbox } from '../../../components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import { TransactionsTableSkeleton } from '../../../components/ui/SkeletonSuite';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  Clock,
  DeviceMobile,
  FilePdf,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Plus,
  MagnifyingGlass,
  CurrencyDollar,
  Receipt
} from '@phosphor-icons/react';
import { generateReceiptPDF } from '../../../utils/receiptGenerator';
import { toast } from 'sonner';

const Transactions = () => {
  const { isAdmin, isAgent } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [properties, setProperties] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    payment_method: 'all',
    transaction_type: 'all',
    status: 'all',
  });
  const [addDialog, setAddDialog] = useState(false);
  const [formData, setFormData] = useState({
    property_id: '',
    tenant_id: '',
    amount: '',
    payment_method: 'mpesa',
    transaction_type: 'rent',
    selectedCharges: ['rent'], // Default to rent
    water_units_used: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState(null);

  useEffect(() => {
    fetchData();
  }, [filters]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.payment_method && filters.payment_method !== 'all') params.payment_method = filters.payment_method;
      if (filters.transaction_type && filters.transaction_type !== 'all') params.transaction_type = filters.transaction_type;
      if (filters.status && filters.status !== 'all') params.status = filters.status;

      const [transactionsRes, propertiesRes, tenantsRes] = await Promise.all([
        transactionsAPI.getAll(params),
        propertiesAPI.getAll(),
        tenantsAPI.getAll(),
      ]);
      setTransactions(Array.isArray(transactionsRes.data) ? transactionsRes.data : transactionsRes.data?.data || []);
      setProperties(Array.isArray(propertiesRes.data) ? propertiesRes.data : propertiesRes.data?.data || []);
      setTenants(Array.isArray(tenantsRes.data) ? tenantsRes.data : tenantsRes.data?.data || []);
    } catch (err) {
      toast.error('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePropertyChange = (propertyId) => {
    const property = Array.isArray(properties) ? properties.find(p => p.property_id === propertyId) : null;
    setSelectedProperty(property);
    
    // Default to 'rent' and update amount based on property price
    setFormData(f => ({ 
      ...f, 
      property_id: propertyId, 
      tenant_id: '',
      amount: property ? property.price.toString() : '',
      selectedCharges: ['rent'],
      water_units_used: ''
    }));
  };

  const calculateTotal = (selected, property, unitsUsed) => {
    if (!property) return 0;
    let total = 0;
    if (selected.includes('rent')) total += property.price || 0;
    
    const defaults = property.default_charges || {};
    Object.keys(defaults).forEach(charge => {
      if (selected.includes(charge)) {
        if (charge === 'water' && property.water_billing_mode === 'metered') {
          total += (parseFloat(property.water_meter_rate) || 0) * (parseFloat(unitsUsed) || 0);
        } else {
          total += parseFloat(defaults[charge]) || 0;
        }
      }
    });
    return total;
  };

  const handleChargeToggle = (charge) => {
    setFormData(prev => {
      const newSelected = prev.selectedCharges.includes(charge)
        ? prev.selectedCharges.filter(c => c !== charge)
        : [...prev.selectedCharges, charge];
      
      return {
        ...prev,
        selectedCharges: newSelected,
        amount: calculateTotal(newSelected, selectedProperty, prev.water_units_used).toString()
      };
    });
  };

  const handleVerify = async (id) => {
    try {
      setSubmitting(true);
      await transactionsAPI.verify(id);
      toast.success('Transaction verified successfully');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWaterUnitsChange = (e) => {
    const units = e.target.value;
    setFormData(prev => ({
      ...prev,
      water_units_used: units,
      amount: calculateTotal(prev.selectedCharges, selectedProperty, units).toString()
    }));
  };

  const handleDownloadReceipt = (txn) => {
    generateReceiptPDF({
      type: 'OFFICIAL PAYMENT RECEIPT',
      receiptNumber: txn.receipt_number || `TN-TXN-${txn.transaction_id.slice(-6)}`,
      date: formatDate(txn.created_at),
      billedTo: txn.tenant_name || 'Valued Tenant',
      billedBy: txn.property_title || 'Tenna Managed Property',
      amount: txn.amount,
      currency: 'KES',
      items: (txn.breakdown || []).length > 0 
        ? txn.breakdown.map(b => ({ description: b.type.replace('_', ' ').toUpperCase(), amount: b.amount }))
        : [{ description: txn.transaction_type.toUpperCase(), amount: txn.amount }],
      status: txn.status === 'completed' ? 'PAID' : 'PENDING'
    });
    toast.success('Receipt generated');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const breakdown = formData.selectedCharges.map(charge => {
        if (charge === 'rent') return { type: 'rent', amount: selectedProperty.price };
        if (charge === 'water' && selectedProperty.water_billing_mode === 'metered') {
          return { type: 'water', amount: (parseFloat(selectedProperty.water_meter_rate) || 0) * (parseFloat(formData.water_units_used) || 0), details: `${formData.water_units_used} units` };
        }
        return { type: charge, amount: selectedProperty.default_charges?.[charge] || 0 };
      });

      const data = {
        ...formData,
        amount: parseFloat(formData.amount),
        breakdown
      };
      await transactionsAPI.create(data);
      toast.success('Payment recorded successfully');
      setAddDialog(false);
      setFormData({
        property_id: '',
        tenant_id: '',
        amount: '',
        payment_method: 'mpesa',
        transaction_type: 'rent',
        selectedCharges: ['rent'],
        water_units_used: ''
      });
      setSelectedProperty(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to record payment');
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-KE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const filteredTransactions = transactions.filter(txn =>
    txn.receipt_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    txn.tenant_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    txn.property_title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="badge-success flex items-center gap-1">
            <CheckCircle size={14} weight="fill" />
            Completed
          </span>
        );
      case 'pending':
        return (
          <span className="badge-warning flex items-center gap-1">
            <Clock size={14} />
            Pending
          </span>
        );
      case 'pending_verification':
        return (
          <span className="badge-warning flex items-center gap-1 bg-blue-100 text-blue-700">
            <ShieldCheck size={14} />
            Verification Needed
          </span>
        );
      case 'failed':
        return (
          <span className="badge-danger flex items-center gap-1">
            <XCircle size={14} />
            Failed
          </span>
        );
      default:
        return <span className="badge-neutral">{status}</span>;
    }
  };

  const getPaymentMethodBadge = (method) => {
    switch (method) {
      case 'mpesa':
        return <span className="payment-mpesa"><DeviceMobile size={14} /> M-Pesa</span>;
      case 'airtel':
        return <span className="payment-airtel"><DeviceMobile size={14} /> Airtel</span>;
      case 'tkash':
        return <span className="payment-tkash"><DeviceMobile size={14} /> T-Kash</span>;
      default:
        return <span className="badge-neutral">{method}</span>;
    }
  };

  const propertyTenants = tenants.filter(t => t.property_id === formData.property_id);

  if (!isAdmin && !isAgent) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <p className="text-text-secondary">You don't have permission to access this page.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 fade-in" data-testid="transactions-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-text-primary">Transactions</h1>
          <p className="text-text-secondary mt-1">Manage rent collection and payments</p>
        </div>
        <Button
          className="bg-primary hover:bg-primary-hover text-white"
          onClick={() => setAddDialog(true)}
          data-testid="collect-rent-btn"
        >
          <Plus size={20} className="mr-2" />
          Collect Rent
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
              <Input
                placeholder="Search by receipt, tenant, or property..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-surface-alt border-border"
                data-testid="transaction-search-input"
              />
            </div>
            <Select value={filters.payment_method} onValueChange={(v) => setFilters(f => ({ ...f, payment_method: v }))}>
              <SelectTrigger className="w-full sm:w-40" data-testid="filter-payment-method">
                <SelectValue placeholder="Payment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Methods</SelectItem>
                <SelectItem value="mpesa">M-Pesa</SelectItem>
                <SelectItem value="airtel">Airtel Money</SelectItem>
                <SelectItem value="tkash">T-Kash</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.transaction_type} onValueChange={(v) => setFilters(f => ({ ...f, transaction_type: v }))}>
              <SelectTrigger className="w-full sm:w-40" data-testid="filter-transaction-type">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="rent">Rent</SelectItem>
                <SelectItem value="deposit">Deposit</SelectItem>
                <SelectItem value="service_charge">Service Charge</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.status} onValueChange={(v) => setFilters(f => ({ ...f, status: v }))}>
              <SelectTrigger className="w-full sm:w-40" data-testid="filter-transaction-status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      {loading ? (
        <TransactionsTableSkeleton rows={7} />
      ) : filteredTransactions.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <CurrencyDollar size={48} className="mx-auto text-text-secondary mb-4" />
            <h3 className="text-lg font-medium text-text-primary">No transactions found</h3>
            <p className="text-text-secondary mt-1">
              {searchTerm || Object.values(filters).some(v => v)
                ? 'Try adjusting your filters'
                : 'Transactions will appear here once you collect rent'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="table-header">Receipt</TableHead>
                  <TableHead className="table-header">Property / Tenant</TableHead>
                  <TableHead className="table-header">Amount</TableHead>
                  <TableHead className="table-header">Type</TableHead>
                  <TableHead className="table-header">Payment</TableHead>
                  <TableHead className="table-header">Status</TableHead>
                  <TableHead className="table-header">Date</TableHead>
                  <TableHead className="table-header text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.map((txn) => (
                  <TableRow key={txn.transaction_id} data-testid={`transaction-row-${txn.transaction_id}`}>
                    <TableCell className="table-cell">
                      <div className="flex items-center gap-2">
                        <Receipt size={16} className="text-emerald-600" />
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">Official Receipt</span>
                      </div>
                    </TableCell>
                    <TableCell className="table-cell">
                      <div>
                        <p className="font-medium text-text-primary">{txn.property_title}</p>
                        <p className="text-xs text-text-secondary">{txn.tenant_name}</p>
                      </div>
                    </TableCell>
                    <TableCell className="table-cell">
                      <span className="font-medium text-text-primary">
                        {formatCurrency(txn.amount)}
                      </span>
                    </TableCell>
                    <TableCell className="table-cell">
                      <span className="capitalize text-sm">{txn.transaction_type.replace('_', ' ')}</span>
                    </TableCell>
                    <TableCell className="table-cell">
                      {getPaymentMethodBadge(txn.payment_method)}
                    </TableCell>
                    <TableCell className="table-cell">
                      {getStatusBadge(txn.status)}
                    </TableCell>
                    <TableCell className="table-cell text-sm text-text-secondary">
                      {formatDate(txn.created_at)}
                    </TableCell>
                    <TableCell className="table-cell text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs border-primary/20 text-primary hover:bg-primary/5"
                          onClick={() => handleDownloadReceipt(txn)}
                        >
                          <FilePdf size={14} className="mr-1.5" />
                          Receipt
                        </Button>
                        {txn.status !== 'completed' && txn.status !== 'failed' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs border-success text-success hover:bg-success hover:text-white"
                            onClick={() => handleVerify(txn.transaction_id)}
                            disabled={submitting}
                          >
                            Verify
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Collect Rent Dialog */}
      <Dialog open={addDialog} onOpenChange={setAddDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Collect Rent / Payment</DialogTitle>
            <DialogDescription>
              Record a payment via M-Pesa, Airtel Money, or T-Kash.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto px-1 py-1">
            <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="property_id">Property *</Label>
              <Select
                value={formData.property_id}
                onValueChange={handlePropertyChange}
              >
                <SelectTrigger data-testid="txn-property-select">
                  <SelectValue placeholder="Select property" />
                </SelectTrigger>
                <SelectContent>
                  {properties.map(prop => (
                    <SelectItem
                      key={prop.property_id}
                      value={prop.property_id}
                    >
                      {prop.title} {prop.status === 'available' ? '(Vacancies Available)' : prop.status !== 'occupied' ? '(Unoccupied)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tenant_id">Tenant *</Label>
              <Select
                value={formData.tenant_id}
                onValueChange={(v) => setFormData(f => ({ ...f, tenant_id: v }))}
                disabled={!formData.property_id}
              >
                <SelectTrigger data-testid="txn-tenant-select">
                  <SelectValue placeholder={formData.property_id ? "Select tenant" : "Select property first"} />
                </SelectTrigger>
                <SelectContent>
                  {propertyTenants.map(tenant => (
                    <SelectItem key={tenant.tenant_id} value={tenant.tenant_id}>
                      {tenant.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Select Charges *</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-surface-alt p-4 rounded-lg border border-border">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="charge-rent" 
                    checked={formData.selectedCharges.includes('rent')}
                    onCheckedChange={() => handleChargeToggle('rent')}
                  />
                  <Label htmlFor="charge-rent" className="text-sm cursor-pointer font-medium">Rent</Label>
                </div>
                {['water', 'electricity', 'service_charge', 'wifi', 'garbage', 'Security'].map(charge => (
                  <div key={charge} className="flex items-center space-x-2">
                    <Checkbox 
                      id={`charge-${charge}`}
                      checked={formData.selectedCharges.includes(charge)}
                      onCheckedChange={() => handleChargeToggle(charge)}
                    />
                    <Label htmlFor={`charge-${charge}`} className="text-sm cursor-pointer capitalize">
                      {charge.replace('_', ' ')}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {formData.selectedCharges.includes('water') && selectedProperty?.water_billing_mode === 'metered' && (
              <div className="space-y-2 bg-primary/5 p-4 rounded-lg border border-primary/20">
                <Label htmlFor="water_units_used" className="text-primary font-medium">Water Units / Meters Used *</Label>
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                  <Input
                    id="water_units_used"
                    type="number"
                    value={formData.water_units_used}
                    onChange={handleWaterUnitsChange}
                    required
                    min="0"
                    placeholder={`Rate: \${selectedProperty.water_meter_rate} / unit`}
                    className="bg-surface font-bold w-full sm:w-1/2"
                  />
                  <div className="text-sm text-text-secondary">
                    Total: <span className="font-bold text-text-primary">{formatCurrency((parseFloat(selectedProperty.water_meter_rate) || 0) * (parseFloat(formData.water_units_used) || 0))}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="amount">Total Amount (KES) *</Label>
                <Input
                  id="amount"
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData(f => ({ ...f, amount: e.target.value }))}
                  required
                  min="0"
                  className="bg-surface-alt font-bold text-primary"
                  data-testid="txn-amount-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="transaction_type">Primary Type *</Label>
                <Select
                  value={formData.transaction_type}
                  onValueChange={(v) => setFormData(f => ({ ...f, transaction_type: v }))}
                >
                  <SelectTrigger data-testid="txn-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="rent">Rent Payment</SelectItem>
                    <SelectItem value="deposit">Deposit</SelectItem>
                    <SelectItem value="other">Other / Multi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Payment Method *</Label>
              <div className="grid grid-cols-3 gap-2">
                {['mpesa', 'airtel', 'tkash'].map((method) => (
                  <button
                    key={method}
                    type="button"
                    className={`p-3 rounded-lg border-2 transition-all ${formData.payment_method === method
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                      }`}
                    onClick={() => setFormData(f => ({ ...f, payment_method: method }))}
                    data-testid={`payment-method-${method}`}
                  >
                    <DeviceMobile size={24} className={`mx-auto mb-1 ${method === 'mpesa' ? 'text-green-600' :
                        method === 'airtel' ? 'text-red-600' :
                          'text-blue-600'
                      }`} />
                    <span className="text-xs font-medium">
                      {method === 'mpesa' ? 'M-Pesa' : method === 'airtel' ? 'Airtel' : 'T-Kash'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-surface-alt p-4 rounded-lg">
              <p className="text-xs text-text-secondary mb-2">Payment Processing (Mock)</p>
              <p className="text-sm text-text-primary">
                This is a demo. In production, this would trigger an STK push to the tenant's phone number via {formData.payment_method === 'mpesa' ? 'Safaricom M-Pesa' : formData.payment_method === 'airtel' ? 'Airtel Money' : 'Telkom T-Kash'} API.
              </p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddDialog(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-primary hover:bg-primary-hover text-white"
                disabled={submitting || !formData.property_id || !formData.tenant_id || !formData.amount}
                data-testid="txn-submit-btn"
              >
                {submitting ? 'Processing...' : 'Record Payment'}
              </Button>
            </DialogFooter>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Transactions;
