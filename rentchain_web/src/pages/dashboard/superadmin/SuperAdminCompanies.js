import React, { useState, useEffect } from 'react';
import { api } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { 
  Buildings, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Link as LinkIcon,
  Plus,
  ShieldCheck,
  Funnel
} from '@phosphor-icons/react';
import { toast } from 'sonner';

const SuperAdminCompanies = () => {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchCompanies = async () => {
    try {
      const res = await api.get('/superadmin/companies');
      setCompanies(res.data);
    } catch (err) {
      toast.error('Failed to fetch agencies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleStatusUpdate = async (id, status) => {
    try {
      await api.put(`/superadmin/companies/${id}/status`, { status });
      toast.success(`Agency marked as ${status}`);
      fetchCompanies();
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const filteredCompanies = companies.filter(c => {
    if (filter === 'all') return true;
    return c.status === filter;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-text-primary">Agency Registry</h1>
          <p className="text-text-secondary mt-1">Manage and approve real estate companies on RentChain.</p>
        </div>
        <div className="flex items-center gap-2 bg-surface-alt p-1 rounded-xl border border-border">
          {['all', 'pending', 'active', 'frozen'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${
                filter === f ? 'bg-primary text-white shadow-lg' : 'text-text-secondary hover:bg-surface'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCompanies.map((c) => (
          <Card key={c.company_id} className="card-hover group border-border/50 overflow-hidden">
            <div className={`h-1.5 w-full ${
              c.status === 'active' ? 'bg-success' : 
              c.status === 'pending' ? 'bg-warning' : 
              'bg-danger'
            }`} />
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div className="w-12 h-12 rounded-xl bg-surface-alt border border-border flex items-center justify-center overflow-hidden">
                  {c.branding?.logo_url ? (
                    <img src={c.branding.logo_url} alt={c.name} className="w-full h-full object-cover" />
                  ) : (
                    <Buildings size={24} className="text-text-secondary opacity-40" />
                  )}
                </div>
                <div className={`px-2 py-0.5 rounded-full text-[10px] font-black tracking-widest uppercase ${
                  c.status === 'active' ? 'bg-success/10 text-success' : 
                  c.status === 'pending' ? 'bg-warning/10 text-warning' : 
                  'bg-danger/10 text-danger'
                }`}>
                  {c.status}
                </div>
              </div>
              <CardTitle className="text-xl font-bold mt-4 line-clamp-1">{c.name}</CardTitle>
              <p className="text-xs text-text-secondary flex items-center gap-1 mt-1">
                <LinkIcon size={12} />
                rentchain.co.ke/c/{c.subdomain}
              </p>
            </CardHeader>
            <CardContent className="space-y-6 pt-0">
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="p-3 bg-surface-alt rounded-xl border border-border">
                  <p className="text-[10px] font-black uppercase tracking-widest text-text-secondary opacity-60">Properties</p>
                  <p className="text-2xl font-bold text-text-primary mt-1">{c.property_count || 0}</p>
                </div>
                <div className="p-3 bg-surface-alt rounded-xl border border-border">
                  <p className="text-[10px] font-black uppercase tracking-widest text-text-secondary opacity-60">Tenants</p>
                  <p className="text-2xl font-bold text-text-primary mt-1">{c.tenant_count || 0}</p>
                </div>
              </div>

              <div className="flex gap-2">
                {c.status === 'pending' && (
                  <Button 
                    className="flex-1 bg-success hover:bg-success/90 text-white shadow-lg shadow-success/10"
                    onClick={() => handleStatusUpdate(c.company_id, 'active')}
                  >
                    <CheckCircle size={18} className="mr-2" />
                    Approve
                  </Button>
                )}
                {c.status === 'active' && (
                  <Button 
                    variant="outline"
                    className="flex-1 border-danger/20 text-danger hover:bg-danger/5"
                    onClick={() => handleStatusUpdate(c.company_id, 'frozen')}
                  >
                    <Clock size={18} className="mr-2" />
                    Freeze
                  </Button>
                )}
                {c.status === 'frozen' && (
                  <Button 
                    className="flex-1 bg-primary text-white"
                    onClick={() => handleStatusUpdate(c.company_id, 'active')}
                  >
                    <CheckCircle size={18} className="mr-2" />
                    Activate
                  </Button>
                )}
                <Button variant="ghost" size="icon" className="border border-border">
                  <ShieldCheck size={18} />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredCompanies.length === 0 && (
          <div className="col-span-full py-20 text-center space-y-4">
            <Buildings size={64} className="mx-auto text-text-secondary opacity-20" />
            <h3 className="text-xl font-bold text-text-secondary">No agencies found</h3>
            <p className="text-sm text-text-secondary max-w-xs mx-auto">There are currently no real estate companies matching this filter.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SuperAdminCompanies;
