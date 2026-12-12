import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { communitiesAPI, propertiesAPI } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  Handshake,
  Plus,
  Buildings,
  Wrench,
  Users,
  CurrencyDollar,
} from '@phosphor-icons/react';
import { toast } from 'sonner';

const Communities = () => {
  const { isAdmin, isAgent } = useAuth();
  const [communities, setCommunities] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addDialog, setAddDialog] = useState(false);
  const [maintenanceDialog, setMaintenanceDialog] = useState({ open: false, communityId: null });
  const [formData, setFormData] = useState({
    property_id: '',
    service_charge: '',
    sacco_id: '',
  });
  const [maintenanceData, setMaintenanceData] = useState({
    title: '',
    description: '',
    priority: 'medium',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [communitiesRes, propertiesRes] = await Promise.all([
        communitiesAPI.getAll(),
        propertiesAPI.getAll(),
      ]);
      setCommunities(Array.isArray(communitiesRes.data) ? communitiesRes.data : communitiesRes.data?.data || []);
      setProperties(Array.isArray(propertiesRes.data) ? propertiesRes.data : propertiesRes.data?.data || []);
    } catch (err) {
      toast.error('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await communitiesAPI.create({
        property_id: formData.property_id,
        service_charge: parseFloat(formData.service_charge),
        sacco_id: formData.sacco_id || null,
        committee_members: [],
      });
      toast.success('Community created successfully');
      setAddDialog(false);
      setFormData({ property_id: '', service_charge: '', sacco_id: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create community');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMaintenanceSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await communitiesAPI.addMaintenance(maintenanceDialog.communityId, maintenanceData);
      toast.success('Maintenance request added');
      setMaintenanceDialog({ open: false, communityId: null });
      setMaintenanceData({ title: '', description: '', priority: 'medium' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add maintenance request');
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

  const getPropertyTitle = (propertyId) => {
    if (!Array.isArray(properties)) return 'Unknown Property';
    const property = properties.find(p => p.property_id === propertyId);
    return property?.title || 'Unknown Property';
  };

  const existingPropertyIds = Array.isArray(communities) ? communities.map(c => c.property_id) : [];
  const availableProperties = Array.isArray(properties) ? properties.filter(p => !existingPropertyIds.includes(p.property_id)) : [];

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'high':
        return <span className="badge-danger">High</span>;
      case 'medium':
        return <span className="badge-warning">Medium</span>;
      case 'low':
        return <span className="badge-success">Low</span>;
      default:
        return <span className="badge-neutral">{priority}</span>;
    }
  };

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
    <div className="space-y-6 fade-in" data-testid="communities-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-text-primary">Communities & SACCOs</h1>
          <p className="text-text-secondary mt-1">Manage estate communities and housing cooperatives</p>
        </div>
        <Button
          className="bg-primary hover:bg-primary-hover text-white"
          onClick={() => setAddDialog(true)}
          disabled={availableProperties.length === 0}
          data-testid="add-community-btn"
        >
          <Plus size={20} className="mr-2" />
          Add Community
        </Button>
      </div>

      {/* Communities Grid */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : communities.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Handshake size={48} className="mx-auto text-text-secondary mb-4" />
            <h3 className="text-lg font-medium text-text-primary">No communities found</h3>
            <p className="text-text-secondary mt-1">Create a community for your properties</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {communities.map((community) => (
            <Card key={community.community_id} className="card-hover" data-testid={`community-card-${community.community_id}`}>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Buildings size={20} className="text-primary" />
                  {getPropertyTitle(community.property_id)}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Service Charge */}
                <div className="flex items-center justify-between p-3 bg-surface-alt rounded-lg">
                  <div className="flex items-center gap-2">
                    <CurrencyDollar size={18} className="text-success" />
                    <span className="text-sm text-text-secondary">Service Charge</span>
                  </div>
                  <span className="font-medium text-text-primary">
                    {formatCurrency(community.service_charge)}/mo
                  </span>
                </div>

                {/* SACCO */}
                {community.sacco_id && (
                  <div className="flex items-center justify-between p-3 bg-surface-alt rounded-lg">
                    <div className="flex items-center gap-2">
                      <Handshake size={18} className="text-primary" />
                      <span className="text-sm text-text-secondary">SACCO Registration</span>
                    </div>
                    <span className="text-sm font-semibold text-text-primary">{community.sacco_id}</span>
                  </div>
                )}

                {/* Committee Members */}
                <div className="flex items-center justify-between p-3 bg-surface-alt rounded-lg">
                  <div className="flex items-center gap-2">
                    <Users size={18} className="text-accent" />
                    <span className="text-sm text-text-secondary">Committee</span>
                  </div>
                  <span className="text-sm text-text-primary">
                    {community.committee_members?.length || 0} members
                  </span>
                </div>

                {/* Maintenance Requests */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-text-primary flex items-center gap-2">
                      <Wrench size={16} />
                      Maintenance Requests
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setMaintenanceDialog({ open: true, communityId: community.community_id })}
                      data-testid={`add-maintenance-${community.community_id}`}
                    >
                      <Plus size={14} className="mr-1" />
                      Add
                    </Button>
                  </div>
                  {community.maintenance_requests?.length > 0 ? (
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {community.maintenance_requests.slice(0, 3).map((req, idx) => (
                        <div key={idx} className="p-2 bg-surface-alt rounded text-sm">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-text-primary">{req.title}</span>
                            {getPriorityBadge(req.priority)}
                          </div>
                          <p className="text-xs text-text-secondary mt-1 line-clamp-1">{req.description}</p>
                        </div>
                      ))}
                      {community.maintenance_requests.length > 3 && (
                        <p className="text-xs text-text-secondary text-center">
                          +{community.maintenance_requests.length - 3} more
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-text-secondary">No maintenance requests</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Community Dialog */}
      <Dialog open={addDialog} onOpenChange={setAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Community</DialogTitle>
            <DialogDescription>
              Set up a community or SACCO for a property
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Property *</Label>
              <Select
                value={formData.property_id}
                onValueChange={(v) => setFormData(f => ({ ...f, property_id: v }))}
              >
                <SelectTrigger data-testid="community-property-select">
                  <SelectValue placeholder="Select property" />
                </SelectTrigger>
                <SelectContent>
                  {availableProperties.map(prop => (
                    <SelectItem key={prop.property_id} value={prop.property_id}>
                      {prop.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Monthly Service Charge (KES) *</Label>
              <Input
                type="number"
                value={formData.service_charge}
                onChange={(e) => setFormData(f => ({ ...f, service_charge: e.target.value }))}
                placeholder="e.g., 5000"
                required
                min="0"
                className="bg-surface-alt"
                data-testid="community-service-charge-input"
              />
            </div>

            <div className="space-y-2">
              <Label>SACCO ID (Optional)</Label>
              <Input
                value={formData.sacco_id}
                onChange={(e) => setFormData(f => ({ ...f, sacco_id: e.target.value }))}
                placeholder="e.g., SACCO-001"
                className="bg-surface-alt"
                data-testid="community-sacco-input"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddDialog(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-primary hover:bg-primary-hover text-white"
                disabled={submitting || !formData.property_id || !formData.service_charge}
                data-testid="community-submit-btn"
              >
                {submitting ? 'Creating...' : 'Create Community'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Maintenance Dialog */}
      <Dialog open={maintenanceDialog.open} onOpenChange={(open) => setMaintenanceDialog({ open, communityId: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Maintenance Request</DialogTitle>
            <DialogDescription>
              Submit a maintenance request for the community
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleMaintenanceSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                value={maintenanceData.title}
                onChange={(e) => setMaintenanceData(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g., Broken gate"
                required
                className="bg-surface-alt"
                data-testid="maintenance-title-input"
              />
            </div>

            <div className="space-y-2">
              <Label>Description *</Label>
              <Textarea
                value={maintenanceData.description}
                onChange={(e) => setMaintenanceData(f => ({ ...f, description: e.target.value }))}
                placeholder="Describe the issue..."
                required
                rows={3}
                className="bg-surface-alt"
                data-testid="maintenance-description-input"
              />
            </div>

            <div className="space-y-2">
              <Label>Priority</Label>
              <Select
                value={maintenanceData.priority}
                onValueChange={(v) => setMaintenanceData(f => ({ ...f, priority: v }))}
              >
                <SelectTrigger data-testid="maintenance-priority-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMaintenanceDialog({ open: false, communityId: null })}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-primary hover:bg-primary-hover text-white"
                disabled={submitting || !maintenanceData.title || !maintenanceData.description}
                data-testid="maintenance-submit-btn"
              >
                {submitting ? 'Adding...' : 'Add Request'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Communities;
