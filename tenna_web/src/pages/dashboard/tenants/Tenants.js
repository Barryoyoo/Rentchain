import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { tenantsAPI, propertiesAPI } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import { TenantsTableSkeleton } from '../../../components/ui/SkeletonSuite';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  Users,
  Plus,
  MagnifyingGlass,
  Scroll,
  DeviceMobile,
  FilePdf,
  Envelope,
  Phone,
  Star,
  Eye,
  PencilSimple,
  Trash
} from '@phosphor-icons/react';
import { generateReceiptPDF } from '../../../utils/receiptGenerator';
import { toast } from 'sonner';

const Tenants = () => {
  const navigate = useNavigate();
  const { isAdmin, isAgent } = useAuth();
  const [tenants, setTenants] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('');
  const [deleteDialog, setDeleteDialog] = useState({ open: false, tenant: null });
  const [viewDialog, setViewDialog] = useState({ open: false, tenant: null });
  const [addDialog, setAddDialog] = useState(false);
  const [formData, setFormData] = useState({
    property_id: '',
    name: '',
    email: '',
    phone_country_code: '254',
    phone_number: '',
    id_number: '',
    occupation: '',
    employer: '',
    emergency_contact: '',
    room_number: '',
  });
  const [editDialog, setEditDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sendingBill, setSendingBill] = useState(null); // tenant_id of tenant currently being messaged

  useEffect(() => {
    fetchData();
  }, [propertyFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = propertyFilter ? { property_id: propertyFilter } : {};
      const [tenantsRes, propertiesRes] = await Promise.all([
        tenantsAPI.getAll(params),
        propertiesAPI.getAll(),
      ]);
      setTenants(Array.isArray(tenantsRes.data) ? tenantsRes.data : tenantsRes.data?.data || []);
      setProperties(Array.isArray(propertiesRes.data) ? propertiesRes.data : propertiesRes.data?.data || []);
    } catch (err) {
      toast.error('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await tenantsAPI.delete(deleteDialog.tenant.tenant_id);
      toast.success('Tenant removed successfully');
      setDeleteDialog({ open: false, tenant: null });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to remove tenant');
    }
  };

  const handleDownloadStatement = (tenant) => {
    generateReceiptPDF({
      type: 'BILLING STATEMENT',
      receiptNumber: `STMT-${(tenant.tenant_id || '').slice(-6)}`,
      date: new Date().toLocaleDateString(),
      billedTo: tenant.name,
      billedBy: tenant.agency_name || 'Tenna Property Management',
      amount: tenant.balance || 0,
      currency: 'KES',
      items: [
        { description: 'Current Rent Balance', amount: tenant.balance || 0 }
      ],
      status: (tenant.balance || 0) <= 0 ? 'PAID' : 'PENDING'
    });
    toast.success('Billing statement generated');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // Normalize phone number before submitting
      const raw = formData.phone_number.replace(/\s/g, '');
      let normalizedPhone = raw;
      if (raw.startsWith('0')) normalizedPhone = `+${formData.phone_country_code}${raw.substring(1)}`;
      else if (!raw.startsWith('+')) normalizedPhone = `+${formData.phone_country_code}${raw}`;
      
      await tenantsAPI.create({ ...formData, phone_number: normalizedPhone });
      toast.success('Tenant added successfully. A welcome SMS has been dispatched.');
      setFormData({
        property_id: '',
        name: '',
        email: '',
        phone_country_code: '254',
        phone_number: '',
        id_number: '',
        occupation: '',
        employer: '',
        emergency_contact: '',
        room_number: '',
      });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add tenant');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (tenant) => {
    setFormData({
      tenant_id: tenant.tenant_id,
      name: tenant.name,
      email: tenant.email,
      phone_number: tenant.phone_number,
      id_number: tenant.id_number,
      occupation: tenant.occupation || '',
      employer: tenant.employer || '',
      emergency_contact: tenant.emergency_contact || '',
    });
    setEditDialog(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { tenant_id, ...updateData } = formData;
      await tenantsAPI.update(tenant_id, updateData);
      toast.success('Tenant updated successfully');
      setEditDialog(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to update tenant');
    } finally {
      setSubmitting(false);
    }
  };
  
  const handleSendBill = async (tenantId) => {
    try {
      setSendingBill(tenantId);
      await tenantsAPI.sendBill(tenantId);
      toast.success('Billing SMS sent successfully');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to send billing SMS');
    } finally {
      setSendingBill(null);
    }
  };

  const filteredTenants = tenants.filter(tenant =>
    tenant.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tenant.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tenant.phone_number?.includes(searchTerm)
  );

  const getScoreBadge = (score) => {
    if (score >= 80) return <span className="badge-success">{score}</span>;
    if (score >= 60) return <span className="badge-warning">{score}</span>;
    return <span className="badge-danger">{score}</span>;
  };

  const propsList = Array.isArray(properties) ? properties : [];
  const availableProperties = propsList.filter(p => p.rooms && p.rooms.some(r => r.status === 'vacant'));
  const selectedPropertyRooms = propsList.find(p => p.property_id === formData.property_id)?.rooms || [];
  const availableRooms = selectedPropertyRooms.filter(r => r.status === 'vacant');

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
    <div className="space-y-6 fade-in" data-testid="tenants-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-text-primary">Tenants</h1>
          <p className="text-text-secondary mt-1">Manage tenant information and scoring</p>
        </div>
        <Button
          className="bg-primary hover:bg-primary-hover text-white"
          onClick={() => setAddDialog(true)}
          data-testid="add-tenant-btn"
        >
          <Plus size={20} className="mr-2" />
          Add Tenant
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
              <Input
                placeholder="Search tenants..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-surface-alt border-border"
                data-testid="tenant-search-input"
              />
            </div>
            <Select value={propertyFilter} onValueChange={setPropertyFilter}>
              <SelectTrigger className="w-full sm:w-64" data-testid="filter-property">
                <SelectValue placeholder="Filter by property" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Properties</SelectItem>
                {properties.map(prop => (
                  <SelectItem key={prop.property_id} value={prop.property_id}>
                    {prop.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tenants Table */}
      {loading ? (
        <TenantsTableSkeleton rows={6} />
      ) : filteredTenants.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Users size={48} className="mx-auto text-text-secondary mb-4" />
            <h3 className="text-lg font-medium text-text-primary">No tenants found</h3>
            <p className="text-text-secondary mt-1">
              {searchTerm || propertyFilter ? 'Try adjusting your filters' : 'Get started by adding your first tenant'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="table-header">Tenant</TableHead>
                  <TableHead className="table-header">Contact</TableHead>
                  <TableHead className="table-header">Property</TableHead>
                  <TableHead className="table-header">Score</TableHead>
                  <TableHead className="table-header text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTenants.map((tenant) => (
                  <TableRow key={tenant.tenant_id} data-testid={`tenant-row-${tenant.tenant_id}`}>
                    <TableCell className="table-cell">
                      <div>
                        <p className="font-medium text-text-primary">{tenant.name}</p>
                        {tenant.id_number ? (
                          <p className="text-xs text-text-secondary">National ID: {tenant.id_number}</p>
                        ) : (
                          <p className="text-xs text-text-secondary">Verified Resident</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="table-cell">
                      <div className="space-y-1">
                        <p className="text-sm text-text-secondary flex items-center gap-1">
                          <Envelope size={14} />
                          {tenant.email}
                        </p>
                        <p className="text-sm text-text-secondary flex items-center gap-1">
                          <Phone size={14} />
                          {tenant.phone_number}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="table-cell">
                      <p className="text-sm text-text-primary">{tenant.property_title}</p>
                      {tenant.room_number && (
                        <p className="text-xs text-text-secondary mt-1 tracking-wider uppercase">
                          Unit {(() => {
                            const prop = Array.isArray(properties) ? properties.find(p => p.property_id === tenant.property_id) : null;
                            const room = prop?.rooms?.find(r => r.room_number === tenant.room_number);
                            return room?.room_name ? `${room.room_name} (#${tenant.room_number})` : tenant.room_number;
                          })()}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="table-cell">
                      <div className="flex items-center gap-2">
                        <Star size={16} className="text-warning" weight="fill" />
                        {getScoreBadge(tenant.screening_score)}
                      </div>
                    </TableCell>
                    <TableCell className="table-cell text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setViewDialog({ open: true, tenant })}
                          data-testid={`view-tenant-${tenant.tenant_id}`}
                        >
                          <Eye size={16} />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/dashboard/tenants/${tenant.tenant_id}/lease`)}
                          title="Print Lease Agreement"
                        >
                          <Scroll size={16} />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-primary/5 text-primary hover:bg-primary hover:text-white"
                          onClick={() => handleSendBill(tenant.tenant_id)}
                          disabled={sendingBill === tenant.tenant_id}
                          title="Send Billing SMS"
                        >
                          {sendingBill === tenant.tenant_id ? (
                            <div className="h-4 w-4 border-2 border-primary border-t-transparent animate-spin rounded-full"></div>
                          ) : (
                            <DeviceMobile size={16} />
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(tenant)}
                          data-testid={`edit-tenant-${tenant.tenant_id}`}
                        >
                          <PencilSimple size={16} />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-danger hover:bg-danger hover:text-white"
                          onClick={() => setDeleteDialog({ open: true, tenant })}
                          data-testid={`delete-tenant-${tenant.tenant_id}`}
                        >
                          <Trash size={16} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Add Tenant Dialog */}
      <Dialog open={addDialog} onOpenChange={setAddDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Tenant</DialogTitle>
            <DialogDescription>
              Register a new tenant for one of your properties.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="property_id">Property *</Label>
              <Select
                value={formData.property_id}
                onValueChange={(v) => setFormData(f => ({ ...f, property_id: v }))}
              >
                <SelectTrigger data-testid="tenant-property-select">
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
              {availableProperties.length === 0 && (
                <p className="text-xs text-warning">No available properties with vacant units.</p>
              )}
            </div>

            {formData.property_id && formData.property_id !== 'all' && (
              <div className="space-y-2">
                <Label htmlFor="room_number">Unit / Room *</Label>
                <Select
                  value={formData.room_number}
                  onValueChange={(v) => setFormData(f => ({ ...f, room_number: v }))}
                >
                  <SelectTrigger data-testid="tenant-room-select">
                    <SelectValue placeholder="Select specific unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableRooms.map(room => (
                      <SelectItem key={room.room_number} value={room.room_number}>
                        {room.room_name ? `${room.room_name} (#${room.room_number})` : room.room_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(f => ({ ...f, name: e.target.value }))}
                  required
                  className="bg-surface-alt"
                  data-testid="tenant-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="id_number">ID Number *</Label>
                <Input
                  id="id_number"
                  value={formData.id_number}
                  onChange={(e) => setFormData(f => ({ ...f, id_number: e.target.value }))}
                  required
                  className="bg-surface-alt"
                  data-testid="tenant-id-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(f => ({ ...f, email: e.target.value }))}
                  required
                  className="bg-surface-alt"
                  data-testid="tenant-email-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Phone Number *</Label>
                <div className="flex gap-2">
                  <Select
                    value={formData.phone_country_code}
                    onValueChange={(v) => setFormData(f => ({ ...f, phone_country_code: v }))}
                  >
                    <SelectTrigger className="w-28 bg-surface-alt text-sm flex-shrink-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="254">KE +254</SelectItem>
                      <SelectItem value="255">TZ +255</SelectItem>
                      <SelectItem value="256">UG +256</SelectItem>
                      <SelectItem value="251">ET +251</SelectItem>
                      <SelectItem value="250">RW +250</SelectItem>
                      <SelectItem value="252">SO +252</SelectItem>
                      <SelectItem value="27">ZA +27</SelectItem>
                      <SelectItem value="234">NG +234</SelectItem>
                      <SelectItem value="44">GB +44</SelectItem>
                      <SelectItem value="1">US +1</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    id="phone_number"
                    value={formData.phone_number}
                    onChange={(e) => setFormData(f => ({ ...f, phone_number: e.target.value }))}
                    placeholder="0791 087 502"
                    required
                    className="bg-surface-alt flex-1"
                    data-testid="tenant-phone-input"
                  />
                </div>
                <p className="text-[10px] text-text-secondary">Enter number starting with 0 (e.g. 0712 345 678)</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="occupation">Occupation</Label>
                <Input
                  id="occupation"
                  value={formData.occupation}
                  onChange={(e) => setFormData(f => ({ ...f, occupation: e.target.value }))}
                  className="bg-surface-alt"
                  data-testid="tenant-occupation-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="employer">Employer</Label>
                <Input
                  id="employer"
                  value={formData.employer}
                  onChange={(e) => setFormData(f => ({ ...f, employer: e.target.value }))}
                  className="bg-surface-alt"
                  data-testid="tenant-employer-input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="emergency_contact">Emergency Contact</Label>
              <Input
                id="emergency_contact"
                value={formData.emergency_contact}
                onChange={(e) => setFormData(f => ({ ...f, emergency_contact: e.target.value }))}
                className="bg-surface-alt"
                data-testid="tenant-emergency-input"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddDialog(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-primary hover:bg-primary-hover text-white"
                disabled={submitting || !formData.property_id || !formData.room_number}
                data-testid="tenant-submit-btn"
              >
                {submitting ? 'Adding...' : 'Add Tenant'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Tenant Dialog */}
      <Dialog open={editDialog} onOpenChange={setEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Tenant Information</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit_name">Full Name *</Label>
                <Input
                  id="edit_name"
                  value={formData.name}
                  onChange={(e) => setFormData(f => ({ ...f, name: e.target.value }))}
                  required
                  className="bg-surface-alt"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_id_number">ID Number *</Label>
                <Input
                  id="edit_id_number"
                  value={formData.id_number}
                  onChange={(e) => setFormData(f => ({ ...f, id_number: e.target.value }))}
                  required
                  className="bg-surface-alt"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit_email">Email *</Label>
                <Input
                  id="edit_email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(f => ({ ...f, email: e.target.value }))}
                  required
                  className="bg-surface-alt"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_phone_number">Phone Number *</Label>
                <Input
                  id="edit_phone_number"
                  value={formData.phone_number}
                  onChange={(e) => setFormData(f => ({ ...f, phone_number: e.target.value }))}
                  required
                  className="bg-surface-alt"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit_occupation">Occupation</Label>
                <Input
                  id="edit_occupation"
                  value={formData.occupation}
                  onChange={(e) => setFormData(f => ({ ...f, occupation: e.target.value }))}
                  className="bg-surface-alt"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_employer">Employer</Label>
                <Input
                  id="edit_employer"
                  value={formData.employer}
                  onChange={(e) => setFormData(f => ({ ...f, employer: e.target.value }))}
                  className="bg-surface-alt"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit_emergency_contact">Emergency Contact</Label>
              <Input
                id="edit_emergency_contact"
                value={formData.emergency_contact}
                onChange={(e) => setFormData(f => ({ ...f, emergency_contact: e.target.value }))}
                className="bg-surface-alt"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditDialog(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-primary hover:bg-primary-hover text-white"
                disabled={submitting}
              >
                {submitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Tenant Dialog */}
      <Dialog open={viewDialog.open} onOpenChange={(open) => setViewDialog({ open, tenant: null })}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Tenant Details</DialogTitle>
          </DialogHeader>
          {viewDialog.tenant && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 border-b border-border pb-4">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                  {(viewDialog.tenant.name || '').charAt(0)}
                </div>
                <div>
                  <h3 className="font-heading font-bold text-text-primary text-lg">{viewDialog.tenant.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Star size={14} className="text-warning" weight="fill" />
                    <span className="text-sm font-medium">{viewDialog.tenant.screening_score} Screening Score</span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
                <div>
                  <p className="text-text-secondary text-[10px] uppercase tracking-wider mb-1">Email</p>
                  <p className="font-medium text-text-primary">{viewDialog.tenant.email}</p>
                </div>
                <div>
                  <p className="text-text-secondary text-[10px] uppercase tracking-wider mb-1">Phone</p>
                  <p className="font-medium text-text-primary">{viewDialog.tenant.phone_number}</p>
                </div>
                <div>
                  <p className="text-text-secondary text-[10px] uppercase tracking-wider mb-1">ID Number</p>
                  <p className="font-medium text-text-primary">{viewDialog.tenant.id_number}</p>
                </div>
                <div>
                  <p className="text-text-secondary text-[10px] uppercase tracking-wider mb-1">Occupation</p>
                  <p className="font-medium text-text-primary">{viewDialog.tenant.occupation || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-text-secondary text-[10px] uppercase tracking-wider mb-1">Employer</p>
                  <p className="font-medium text-text-primary">{viewDialog.tenant.employer || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-text-secondary text-[10px] uppercase tracking-wider mb-1">Emergency Contact</p>
                  <p className="font-medium text-text-primary">{viewDialog.tenant.emergency_contact || 'N/A'}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-text-secondary text-[10px] uppercase tracking-wider mb-1">Assigned Property</p>
                  <p className="font-medium text-primary">{viewDialog.tenant.property_title}</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button 
                variant="outline"
                className="bg-primary/10 text-primary hover:bg-primary/20"
                onClick={() => handleDownloadStatement(viewDialog.tenant)}
            >
                <FilePdf size={18} className="mr-2" />
                Statement
            </Button>
            <Button 
                variant="outline"
                className="bg-primary/10 text-primary hover:bg-primary/20"
                onClick={() => navigate(`/dashboard/tenants/${viewDialog.tenant.tenant_id}/lease`)}
            >
                <Scroll size={18} className="mr-2" />
                Lease Agreement
            </Button>
            <Button onClick={() => setViewDialog({ open: false, tenant: null })}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ open, tenant: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Tenant</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove "{deleteDialog.tenant?.name}"? The property will be marked as available again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog({ open: false, tenant: null })}>
              Cancel
            </Button>
            <Button
              className="bg-danger hover:bg-danger/90 text-white"
              onClick={handleDelete}
              data-testid="confirm-delete-tenant-btn"
            >
              Remove Tenant
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Tenants;
