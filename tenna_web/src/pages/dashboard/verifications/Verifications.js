import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { verificationsAPI, propertiesAPI } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import { VerificationsTableSkeleton } from '../../../components/ui/SkeletonSuite';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  ShieldCheck,
  Clock,
  Warning,
  CheckCircle,
  XCircle,
  Link as LinkIcon,
} from '@phosphor-icons/react';
import { toast } from 'sonner';

const Verifications = () => {
  const { isAdmin, isAgent, isSuper } = useAuth();
  const [verifications, setVerifications] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [actionDialog, setActionDialog] = useState({ open: false, verification: null, action: null });

  useEffect(() => {
    fetchData();
    
    // Real-time Sync: Poll for updates every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [statusFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = statusFilter && statusFilter !== 'all' ? { status: statusFilter } : {};
      const [verificationsRes, propertiesRes] = await Promise.all([
        verificationsAPI.getAll(params),
        propertiesAPI.getAll(),
      ]);
      const vList = Array.isArray(verificationsRes.data)
        ? verificationsRes.data
        : verificationsRes.data?.data || [];
      const pList = Array.isArray(propertiesRes.data)
        ? propertiesRes.data
        : propertiesRes.data?.data || [];
      setVerifications(vList);
      setProperties(pList);
    } catch (err) {
      toast.error('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async () => {
    try {
      if (actionDialog.action === 'approve') {
        await verificationsAPI.approve(actionDialog.verification.verification_id);
        toast.success('Verification approved and blockchain hash generated');
      } else {
        await verificationsAPI.reject(actionDialog.verification.verification_id);
        toast.success('Verification rejected');
      }
      setActionDialog({ open: false, verification: null, action: null });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to process verification');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'verified':
        return (
          <span className="badge-success flex items-center gap-1">
            <CheckCircle size={14} weight="fill" />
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
            <XCircle size={14} />
            Rejected
          </span>
        );
      default:
        return <span className="badge-neutral">{status}</span>;
    }
  };

  const getPropertyTitle = (propertyId) => {
    if (!Array.isArray(properties)) return 'Unknown Property';
    const property = properties.find(p => p.property_id === propertyId);
    return property?.title || 'Unknown Property';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-KE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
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
    <div className="space-y-6 fade-in" data-testid="verifications-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-text-primary">Title Deed Verifications</h1>
          <p className="text-text-secondary mt-1">Blockchain-based property ownership verification</p>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48" data-testid="filter-verification-status">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="verified">Verified</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Info Card */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="p-4 flex items-start gap-4">
          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
            <ShieldCheck size={20} className="text-primary" />
          </div>
          <div>
            <h3 className="font-medium text-text-primary">Blockchain Verification</h3>
            <p className="text-sm text-text-secondary mt-1">
              Once verified, a unique blockchain hash is generated for each property's title deed. This provides an immutable record of ownership verification that can be independently verified.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Verifications Table */}
      {loading ? (
        <VerificationsTableSkeleton rows={6} />
      ) : verifications.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <ShieldCheck size={48} className="mx-auto text-text-secondary mb-4" />
            <h3 className="text-lg font-medium text-text-primary">No verifications found</h3>
            <p className="text-text-secondary mt-1">
              {statusFilter ? 'Try changing the filter' : 'Verification requests will appear here'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="table-header">Property</TableHead>
                  <TableHead className="table-header">Title Deed</TableHead>
                  <TableHead className="table-header">Status</TableHead>
                  <TableHead className="table-header">Blockchain Hash</TableHead>
                  <TableHead className="table-header">Verified Date</TableHead>
                  {isSuper && <TableHead className="table-header text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {verifications.map((verification) => (
                  <TableRow key={verification.verification_id} data-testid={`verification-row-${verification.verification_id}`}>
                    <TableCell className="table-cell">
                      <span className="font-medium text-text-primary">
                        {verification.property_title || getPropertyTitle(verification.property_id)}
                      </span>
                    </TableCell>
                    <TableCell className="table-cell">
                      <span className="font-mono text-sm">{verification.title_deed_number}</span>
                    </TableCell>
                    <TableCell className="table-cell">
                      {getStatusBadge(verification.verification_status)}
                    </TableCell>
                    <TableCell className="table-cell">
                      {verification.blockchain_hash ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                            Verified Ledger Record
                          </span>
                          <button
                            className="text-primary hover:text-primary-hover p-1 rounded hover:bg-surface-alt transition-colors"
                            onClick={() => {
                              navigator.clipboard.writeText(verification.blockchain_hash);
                              toast.success('Audit proof copied');
                            }}
                            title="Copy audit hash proof"
                          >
                            <LinkIcon size={14} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-text-secondary">-</span>
                      )}
                    </TableCell>
                    <TableCell className="table-cell text-sm text-text-secondary">
                      {formatDate(verification.verified_at)}
                    </TableCell>
                    {isSuper && (
                      <TableCell className="table-cell text-right">
                        {verification.verification_status === 'pending' && (
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              className="bg-success hover:bg-success/90 text-white"
                              onClick={() => setActionDialog({ open: true, verification, action: 'approve' })}
                              data-testid={`approve-verification-${verification.verification_id}`}
                            >
                              <CheckCircle size={16} className="mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-danger hover:bg-danger hover:text-white"
                              onClick={() => setActionDialog({ open: true, verification, action: 'reject' })}
                              data-testid={`reject-verification-${verification.verification_id}`}
                            >
                              <XCircle size={16} className="mr-1" />
                              Reject
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Action Confirmation Dialog */}
      <Dialog open={actionDialog.open} onOpenChange={(open) => setActionDialog({ open, verification: null, action: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog.action === 'approve' ? 'Approve Verification' : 'Reject Verification'}
            </DialogTitle>
            <DialogDescription>
              {actionDialog.action === 'approve'
                ? 'This will generate a blockchain hash for the title deed and mark the property as verified.'
                : 'This will reject the verification request. The agent can resubmit after addressing issues.'}
            </DialogDescription>
          </DialogHeader>
          <div className="p-4 bg-surface-alt rounded-lg">
            <p className="text-sm"><strong>Property:</strong> {actionDialog.verification?.property_title || getPropertyTitle(actionDialog.verification?.property_id)}</p>
            <p className="text-sm mt-1"><strong>Title Deed:</strong> {actionDialog.verification?.title_deed_number}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog({ open: false, verification: null, action: null })}>
              Cancel
            </Button>
            <Button
              className={actionDialog.action === 'approve'
                ? 'bg-success hover:bg-success/90 text-white'
                : 'bg-danger hover:bg-danger/90 text-white'}
              onClick={handleAction}
              data-testid="confirm-action-btn"
            >
              {actionDialog.action === 'approve' ? 'Approve & Generate Hash' : 'Reject Verification'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Verifications;
