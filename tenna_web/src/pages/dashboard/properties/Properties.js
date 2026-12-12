import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { propertiesAPI, verificationsAPI } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { PropertyGridSkeleton } from '../../../components/ui/SkeletonSuite';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  Buildings,
  MagnifyingGlass,
  Plus,
  MapPin,
  Bed,
  Bathtub,
  Ruler,
  ShieldCheck,
  Clock,
  Warning,
  Trash,
  PencilSimple,
  Eye,
} from '@phosphor-icons/react';
import { Dot } from 'lucide-react';
import { toast } from 'sonner';

const Properties = () => {
  const navigate = useNavigate();
  const { isAdmin, isAgent, isGuest } = useAuth();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    property_type: 'all',
    verification_status: 'all',
    status: 'all',
  });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, property: null });

  useEffect(() => {
    fetchProperties();
    
    // Real-time Sync: Poll for updates every 30 seconds
    const interval = setInterval(fetchProperties, 30000);
    return () => clearInterval(interval);
  }, [filters]);

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.property_type && filters.property_type !== 'all') params.property_type = filters.property_type;
      if (filters.verification_status && filters.verification_status !== 'all') params.verification_status = filters.verification_status;
      if (filters.status && filters.status !== 'all') params.status = filters.status;

      const response = await propertiesAPI.getAll(params);
      setProperties(Array.isArray(response.data) ? response.data : response.data?.data || []);
    } catch (err) {
      toast.error('Failed to load properties');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await propertiesAPI.delete(deleteDialog.property.property_id);
      toast.success('Property deleted successfully');
      setDeleteDialog({ open: false, property: null });
      fetchProperties();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete property');
    }
  };

  const handleRequestVerification = async (propertyId) => {
    try {
      await verificationsAPI.request(propertyId);
      toast.success('Verification requested successfully');
      fetchProperties();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to request verification');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const propList = Array.isArray(properties) ? properties : [];
  const filteredProperties = propList.filter(prop =>
    prop.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prop.location?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getVerificationBadge = (status) => {
    switch (status) {
      case 'verified':
        return (
          <span className="badge-success flex items-center gap-1">
            <ShieldCheck size={14} weight="fill" />
            Verified
          </span>
        );
      case 'pending':
        return (
          <span className="badge-warning flex items-center gap-1">
            <Clock size={14} />
            Pending
          </span>
        );
      case 'rejected':
        return (
          <span className="badge-danger flex items-center gap-1">
            <Warning size={14} />
            Rejected
          </span>
        );
      default:
        return (
          <span className="badge-neutral">Unverified</span>
        );
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'available':
        return <span className="badge-success">Available</span>;
      case 'occupied':
        return <span className="badge-warning">Occupied</span>;
      case 'maintenance':
        return <span className="badge-neutral">Maintenance</span>;
      default:
        return <span className="badge-neutral">{status}</span>;
    }
  };

  return (
    <div className="space-y-6 fade-in" data-testid="properties-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-text-primary">Properties</h1>
          <p className="text-text-secondary mt-1">Manage your real estate portfolio</p>
        </div>
        {(isAdmin || isAgent) && (
          <Link to="/dashboard/properties/new">
            <Button className="bg-primary hover:bg-primary-hover text-white" data-testid="add-property-btn">
              <Plus size={20} className="mr-2" />
              Add Property
            </Button>
          </Link>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
              <Input
                placeholder="Search properties..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-surface-alt border-border"
                data-testid="property-search-input"
              />
            </div>
            <Select value={filters.property_type} onValueChange={(v) => setFilters(f => ({ ...f, property_type: v }))}>
              <SelectTrigger className="w-full sm:w-40" data-testid="filter-type">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="residential">Residential</SelectItem>
                <SelectItem value="commercial">Commercial</SelectItem>
                <SelectItem value="land">Land</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.verification_status} onValueChange={(v) => setFilters(f => ({ ...f, verification_status: v }))}>
              <SelectTrigger className="w-full sm:w-40" data-testid="filter-verification">
                <SelectValue placeholder="Verification" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.status} onValueChange={(v) => setFilters(f => ({ ...f, status: v }))}>
              <SelectTrigger className="w-full sm:w-40" data-testid="filter-status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="occupied">Occupied</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Properties Grid */}
      {loading ? (
        <PropertyGridSkeleton count={6} />
      ) : filteredProperties.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Buildings size={48} className="mx-auto text-text-secondary mb-4" />
            <h3 className="text-lg font-medium text-text-primary">No properties found</h3>
            <p className="text-text-secondary mt-1">
              {searchTerm || Object.values(filters).some(v => v && v !== 'all')
                ? 'Try adjusting your filters'
                : 'Get started by adding your first property'}
            </p>
            {(isAdmin || isAgent) && !searchTerm && (
              <Link to="/dashboard/properties/new">
                <Button className="mt-4 bg-primary hover:bg-primary-hover text-white">
                  <Plus size={20} className="mr-2" />
                  Add Property
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProperties.map((property) => (
            <Card key={property.property_id} className="overflow-hidden card-hover" data-testid={`property-card-${property.property_id}`}>
              {/* Property Image */}
              <div className="relative h-48 bg-surface-alt">
                {property.images?.[0] ? (
                  <img
                    src={property.images[0]}
                    alt={property.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Buildings size={48} className="text-text-secondary" />
                  </div>
                )}
                <div className="absolute top-3 left-3 flex gap-2">
                  {getVerificationBadge(property.verification_status)}
                </div>
                <div className="absolute top-3 right-3">
                  {getStatusBadge(property.status)}
                </div>
              </div>

              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-medium text-text-primary line-clamp-1">{property.title}</h3>
                    <p className="text-sm text-text-secondary flex items-center gap-1 mt-1">
                      <MapPin size={14} />
                      {property.location}
                    </p>
                  </div>
                  <p className="text-lg font-heading font-bold text-primary whitespace-nowrap">
                    {formatCurrency(property.price)}
                  </p>
                </div>

                {/* Property Details */}
                <div className="flex items-center gap-4 mt-4 text-sm text-text-secondary">
                  {property.bedrooms && (
                    <span className="flex items-center gap-1 capitalize">
                      <Bed size={16} />
                      {property.bedrooms === 'bedsitter' ? 'Bedsitter' : `${property.bedrooms} Beds`}
                    </span>
                  )}
                  {property.bathrooms && (
                    <span className="flex items-center gap-1">
                      <Bathtub size={16} />
                      {property.bathrooms} Baths
                    </span>
                  )}
                  {property.size_sqft && (
                    <span className="flex items-center gap-1">
                      <Ruler size={16} />
                      {property.size_sqft.toLocaleString()} sqft
                    </span>
                  )}
                </div>

                <p className="text-xs text-text-secondary mt-2 capitalize flex items-center gap-0.5">
                  {property.property_type}<Dot size={12} />Listed by {property.owner_name}
                </p>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => navigate(`/dashboard/properties/${property.property_id}`)}
                    data-testid={`view-property-${property.property_id}`}
                  >
                    <Eye size={16} className="mr-1" />
                    View
                  </Button>

                  {(isAdmin || isAgent) && property.verification_status !== 'verified' && property.verification_status !== 'pending' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRequestVerification(property.property_id)}
                      data-testid={`verify-property-${property.property_id}`}
                    >
                      <ShieldCheck size={16} />
                    </Button>
                  )}

                  {(isAdmin || isAgent) && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/dashboard/properties/${property.property_id}/edit`)}
                        data-testid={`edit-property-${property.property_id}`}
                      >
                        <PencilSimple size={16} />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-danger hover:bg-danger hover:text-white"
                        onClick={() => setDeleteDialog({ open: true, property })}
                        data-testid={`delete-property-${property.property_id}`}
                      >
                        <Trash size={16} />
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ open, property: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Property</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deleteDialog.property?.title}"? This action cannot be undone and will also remove all associated tenants and transactions.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog({ open: false, property: null })}>
              Cancel
            </Button>
            <Button
              className="bg-danger hover:bg-danger/90 text-white"
              onClick={handleDelete}
              data-testid="confirm-delete-btn"
            >
              Delete Property
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Properties;
