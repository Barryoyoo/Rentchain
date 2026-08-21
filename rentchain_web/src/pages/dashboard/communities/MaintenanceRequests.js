import React, { useState, useEffect } from 'react';
import { communitiesAPI } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  Wrench,
  Plus,
  Clock,
  CheckCircle,
  Warning,
  Info,
  Calendar
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAuth } from '../../../contexts/AuthContext';

const MaintenanceRequests = () => {
  const { user } = useAuth();
  const isTenant = user?.role === 'tenant';

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = isTenant
        ? await communitiesAPI.getMyRequests()
        : await communitiesAPI.getAllRequests();
      setRequests(response.data);
    } catch (err) {
      toast.error('Failed to load maintenance requests');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await communitiesAPI.submitRequest(formData);
      toast.success('Service request pushed! Your agent has been notified.');
      setFormData({ title: '', description: '', priority: 'medium' });
      fetchData();
    } catch (err) {
      toast.error('Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'open':
        return <span className="badge-warning flex items-center gap-1 w-fit"><Clock size={12} /> Open</span>;
      case 'in-progress':
        return <span className="badge-accent flex items-center gap-1 w-fit"><Info size={12} /> In Progress</span>;
      case 'resolved':
        return <span className="badge-success flex items-center gap-1 w-fit"><CheckCircle size={12} weight="fill" /> Resolved</span>;
      default:
        return <span className="badge-neutral w-fit">{status}</span>;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-danger';
      case 'medium': return 'text-warning';
      case 'low': return 'text-success';
      default: return 'text-text-secondary';
    }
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-text-primary">Service Requests</h1>
          <p className="text-text-secondary mt-1">
            {isTenant ? 'Report issues and track repair status' : 'Track and manage tenant service requests'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Card */}
        {isTenant && (
          <Card className="lg:col-span-1 h-fit">
            <CardHeader>
              <CardTitle className="text-lg font-heading flex items-center gap-2">
                <Plus size={20} className="text-primary" />
                New Service Request
              </CardTitle>
              <CardDescription>Describe what needs fixing in your unit.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Issue Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData(f => ({ ...f, title: e.target.value }))}
                    required
                    placeholder="e.g., Leaking Kitchen Sink"
                    className="bg-surface-alt"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(v) => setFormData(f => ({ ...f, priority: v }))}
                  >
                    <SelectTrigger className="bg-surface-alt">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low - Minor issue</SelectItem>
                      <SelectItem value="medium">Medium - Standard repair</SelectItem>
                      <SelectItem value="high">High - Urgent attention</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Detailed Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(f => ({ ...f, description: e.target.value }))}
                    required
                    placeholder="Tell us exactly what is wrong..."
                    className="bg-surface-alt min-h-[100px]"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submitting || !formData.title || !formData.description}
                  className="w-full bg-primary hover:bg-primary-hover text-white flex items-center gap-2"
                >
                  <Wrench size={18} />
                  {submitting ? 'Submitting...' : 'Push Service Request'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* History Card */}
        <Card className={isTenant ? "lg:col-span-2" : "lg:col-span-3"}>
          <CardHeader>
            <CardTitle className="text-lg font-heading">
              {isTenant ? 'My Requests' : 'Incoming Service Requests'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {requests.length === 0 ? (
              <div className="p-12 text-center text-text-secondary italic">
                No active service requests.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    {!isTenant && <TableHead className="table-header">Unit / Tenant ID</TableHead>}
                    <TableHead className="table-header">Issue</TableHead>
                    <TableHead className="table-header">Priority</TableHead>
                    <TableHead className="table-header">Status</TableHead>
                    <TableHead className="table-header">Reported On</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((req) => (
                    <TableRow key={req.request_id}>
                      {!isTenant && (
                        <TableCell className="table-cell">
                          <span className="font-bold text-text-primary text-xs">{req.tenant_id || 'N/A'}</span>
                        </TableCell>
                      )}
                      <TableCell className="table-cell">
                        <div>
                          <p className="font-bold text-text-primary text-sm">{req.title}</p>
                          <p className="text-xs text-text-secondary line-clamp-1 mt-0.5">{req.description}</p>
                        </div>
                      </TableCell>
                      <TableCell className="table-cell">
                        <span className={`text-xs font-black uppercase tracking-widest ${getPriorityColor(req.priority)}`}>
                          {req.priority}
                        </span>
                      </TableCell>
                      <TableCell className="table-cell">
                        {getStatusBadge(req.status)}
                      </TableCell>
                      <TableCell className="table-cell">
                        <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                          <Calendar size={14} />
                          {new Date(req.created_at).toLocaleDateString()}
                        </div>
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

export default MaintenanceRequests;
