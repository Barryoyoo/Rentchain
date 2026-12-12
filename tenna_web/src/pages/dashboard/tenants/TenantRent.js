import React, { useState, useEffect } from 'react';
import { transactionsAPI, analyticsAPI } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  Clock,
  DeviceMobile,
  ArrowRight,
  Info,
  FilePdf,
  CheckCircle,
  XCircle,
  CurrencyDollar
} from '@phosphor-icons/react';
import { generateReceiptPDF } from '../../../utils/receiptGenerator';
import { toast } from 'sonner';

const TenantRent = () => {
  const [transactions, setTransactions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [txnsRes, analyticsRes] = await Promise.all([
        transactionsAPI.getMyTransactions().catch(() => ({ data: [] })),
        analyticsAPI.getDashboard().catch(() => ({ data: {} }))
      ]);
      setTransactions(Array.isArray(txnsRes.data) ? txnsRes.data : []);
      setAnalytics(analyticsRes.data || null);
    } catch (err) {
      toast.error('Failed to load transaction history');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSTKPush = async () => {
    if (!phoneNumber) return toast.error('Please enter a phone number');
    setPaying(true);
    try {
      await transactionsAPI.payReal({ amount: analytics?.overview?.balance || 0, phone: phoneNumber });
      toast.info(`STK Push initiated to ${phoneNumber}. Please enter your M-Pesa PIN.`);
      setPhoneNumber('');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'STK Push failed. Please try again.');
    } finally {
      setPaying(false);
    }
  };

  const handleDownloadReceipt = (txn) => {
    generateReceiptPDF({
      type: 'OFFICIAL RENT RECEIPT',
      receiptNumber: txn.receipt_number || `TN-TXN-${txn.transaction_id.slice(-6)}`,
      date: formatDate(txn.created_at),
      billedTo: analytics?.tenant?.name || 'Valued Tenant',
      billedBy: analytics?.property?.title || 'Tenna Managed Property',
      amount: txn.amount,
      items: (txn.breakdown || []).length > 0
        ? txn.breakdown.map(b => ({ description: b.type.replace('_', ' ').toUpperCase(), amount: b.amount }))
        : [{ description: txn.transaction_type.toUpperCase(), amount: txn.amount }],
      status: txn.status === 'completed' ? 'PAID' : 'PENDING'
    });
    toast.success('Receipt generated');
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
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return <span className="badge-success flex items-center gap-1 w-fit"><CheckCircle size={12} weight="fill" /> Completed</span>;
      case 'pending':
        return <span className="badge-warning flex items-center gap-1 w-fit"><Clock size={12} /> Pending</span>;
      case 'failed':
        return <span className="badge-danger flex items-center gap-1 w-fit"><XCircle size={12} /> Failed</span>;
      default:
        return <span className="badge-neutral w-fit">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const overview = analytics?.overview || {};

  return (
    <div className="space-y-6 fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-text-primary">Pay My Rent</h1>
          <p className="text-text-secondary mt-1">Manage your payments and view history</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Payment Card */}
        <Card className="lg:col-span-1 border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-lg font-heading flex items-center gap-2">
              <CurrencyDollar size={20} className="text-primary" />
              Outstanding Balance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center py-4">
              <p className="text-4xl font-black text-text-primary">
                {formatCurrency(overview.balance || 0)}
              </p>
              <p className="text-xs text-text-secondary mt-2 uppercase tracking-widest font-black">
                Amount Due
              </p>
            </div>

            {overview.agreement_accepted ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber" className="text-sm font-bold text-text-primary">M-Pesa Phone Number</Label>
                  <Input
                    id="phoneNumber"
                    placeholder="e.g. 0712345678 or 254712345678"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="bg-surface-alt border-border text-lg tracking-wide"
                  />
                </div>

                <Button 
                  onClick={handleSTKPush} 
                  disabled={paying || (overview.balance <= 0) || !phoneNumber}
                  className="w-full bg-primary hover:bg-primary-hover text-white py-6 text-lg font-bold shadow-xl shadow-primary/20"
                >
                  {paying ? (
                    <span className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Processing...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <DeviceMobile size={24} />
                      Pay via M-Pesa
                    </span>
                  )}
                </Button>
                <p className="text-[10px] text-center text-text-secondary leading-relaxed">
                  Clicking pay will trigger a secure STK push to the phone number entered above.
                </p>
              </div>
            ) : (
              <div className="bg-warning/10 border border-warning/30 rounded-xl p-6 text-center space-y-4">
                <Info size={32} className="text-warning mx-auto" />
                <div>
                  <h3 className="font-bold text-text-primary mb-1">Agreement Required</h3>
                  <p className="text-xs text-text-secondary">You must accept your lease agreement before you can make payments.</p>
                </div>
                <Button 
                  onClick={async () => {
                    try {
                      setPaying(true);
                      await import('../../../services/api').then(m => m.tenantsAPI.acceptAgreement());
                      toast.success('Agreement accepted');
                      fetchData();
                    } catch(err) {
                      toast.error('Failed to accept agreement');
                    } finally {
                      setPaying(false);
                    }
                  }}
                  disabled={paying}
                  className="w-full bg-warning hover:bg-warning-hover text-white font-bold"
                >
                  {paying ? 'Processing...' : 'Accept Lease Agreement'}
                </Button>
              </div>
            )}

            <div className="p-4 bg-surface rounded-xl border border-primary/10 flex items-start gap-3">
              <Info size={16} className="text-primary mt-0.5" />
              <div>
                <p className="text-xs font-bold text-text-primary">Payment Deadlines</p>
                <p className="text-[10px] text-text-secondary mt-1">Rent is due by the 5th of every month. Late payments may attract a penalty fee.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* History Table */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-heading">Payment History</CardTitle>
            <div className="text-xs text-text-secondary font-medium">
              Total Recorded: {transactions.length}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {transactions.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-sm text-text-secondary italic">No payment records found.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="table-header">Receipt</TableHead>
                    <TableHead className="table-header">Amount</TableHead>
                    <TableHead className="table-header">Type</TableHead>
                    <TableHead className="table-header">Date</TableHead>
                    <TableHead className="table-header">Status</TableHead>
                    <TableHead className="table-header text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((txn) => (
                    <TableRow key={txn.transaction_id}>
                      <TableCell className="table-cell">
                        <div className="flex items-center gap-2">
                          <Receipt size={14} className="text-emerald-600" />
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">Verified Receipt</span>
                        </div>
                      </TableCell>
                      <TableCell className="table-cell font-bold text-text-primary">
                        {formatCurrency(txn.amount)}
                      </TableCell>
                      <TableCell className="table-cell text-xs capitalize">
                        {txn.transaction_type}
                      </TableCell>
                      <TableCell className="table-cell text-xs text-text-secondary">
                        {formatDate(txn.created_at)}
                      </TableCell>
                      <TableCell className="table-cell">
                        {getStatusBadge(txn.status)}
                      </TableCell>
                      <TableCell className="table-cell text-right">
                        <Button
                          size="xs"
                          variant="outline"
                          className="h-7 text-[10px] gap-1.5 border-primary/20 text-primary hover:bg-primary/5 px-2"
                          onClick={() => handleDownloadReceipt(txn)}
                        >
                          <FilePdf size={12} />
                          RECEIPT
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TenantRent;
