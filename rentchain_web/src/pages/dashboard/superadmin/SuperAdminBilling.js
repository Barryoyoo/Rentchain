import React, { useState, useEffect } from 'react';
import { api } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { 
  CurrencyDollar, 
  Envelope, 
  TrendUp, 
  Buildings,
  CheckCircle,
  Clock,
  ArrowRight,
  PaperPlaneTilt,
  SealCheck
} from '@phosphor-icons/react';
import { toast } from 'sonner';

const SuperAdminBilling = () => {
  const [report, setReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dispatching, setDispatching] = useState(null);

  const fetchBilling = async () => {
    try {
      const res = await api.get('/superadmin/billing');
      setReport(res.data);
    } catch (err) {
      toast.error('Failed to load billing report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBilling();
  }, []);

  const sendInvoice = async (id) => {
    try {
      setDispatching(id);
      await api.post(`/superadmin/billing/${id}/invoice`);
      toast.success('Official receipt dispatched with PDF attachment');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to dispatch receipt');
    } finally {
      setDispatching(null);
    }
  };

  const approveSetup = async (id) => {
    try {
      await api.put(`/superadmin/billing/${id}/approve-setup`);
      toast.success('Agency setup fee marked as Paid');
      fetchBilling();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update setup fee status');
    }
  };



  const totalDues = report.reduce((sum, item) => sum + item.monthly_due, 0);
  const totalProperties = report.reduce((sum, item) => sum + item.property_count, 0);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="text-3xl font-heading font-bold text-text-primary">Billing Control</h1>
        <p className="text-text-secondary mt-1">Platform revenue tracking and agency invoicing.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-6">
            <p className="text-xs font-black uppercase tracking-widest text-text-secondary opacity-60">Total Monthly Revenue</p>
            <p className="text-3xl font-heading font-black text-primary mt-2">{formatCurrency(totalDues)}</p>
            <p className="text-[10px] text-text-secondary mt-2">Based on {totalProperties} managed properties</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <p className="text-xs font-black uppercase tracking-widest text-text-secondary opacity-60">Revenue per Unit</p>
            <p className="text-3xl font-heading font-black text-text-primary mt-2">{formatCurrency(2000)}</p>
            <p className="text-[10px] text-text-secondary mt-2">Flat monthly platform fee</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <p className="text-xs font-black uppercase tracking-widest text-text-secondary opacity-60">Active Subscriptions</p>
            <p className="text-3xl font-heading font-black text-success mt-2">{report.length}</p>
            <p className="text-[10px] text-text-secondary mt-2">Agencies with active status</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle>Agency Receipt Tracker</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-surface-alt border-y border-border">
                  <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-text-secondary">Agency Name</th>
                  <th className="px-4 py-4 text-[10px] font-black uppercase tracking-widest text-text-secondary">Properties</th>
                  <th className="px-4 py-4 text-[10px] font-black uppercase tracking-widest text-text-secondary">Platform Due</th>
                  <th className="px-4 py-4 text-[10px] font-black uppercase tracking-widest text-text-secondary text-center">Setup Status</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-center text-text-secondary">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {report.map((item) => (
                  <tr key={item.company_id} className="hover:bg-surface-alt transition-colors group">
                    <td className="px-6 py-4">
                      <p className="font-bold text-text-primary group-hover:text-primary transition-colors">{item.name}</p>
                      <p className="text-[10px] text-text-secondary opacity-60">rentchain.co.ke/c/{item.subdomain}</p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Buildings size={14} className="text-text-secondary" />
                        <span className="font-bold">{item.property_count} Units</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="font-bold text-primary">{formatCurrency(item.monthly_due)}</span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      {item.setup_fee_paid ? (
                        <div className="flex items-center justify-center gap-1 text-success text-[10px] font-black uppercase">
                          <CheckCircle size={14} /> Paid
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-1 text-warning text-[10px] font-black uppercase bg-warning/5 px-2 py-1 rounded-full border border-warning/10">
                          <Clock size={14} /> Pending
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center">
                        <Button 
                          onClick={() => sendInvoice(item.company_id)}
                          disabled={dispatching === item.company_id}
                          className="bg-primary hover:bg-primary-hover text-white text-[10px] font-black uppercase h-9 px-6 rounded-lg shadow-lg shadow-primary/20 flex items-center gap-2 min-w-[120px] justify-center"
                        >
                          {dispatching === item.company_id ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          ) : (
                            <>
                              <PaperPlaneTilt size={16} weight="bold" />
                              Dispatch
                            </>
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SuperAdminBilling;
