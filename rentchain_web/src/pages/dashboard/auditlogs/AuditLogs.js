import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { auditLogsAPI } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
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
  FileText,
  MagnifyingGlass,
  UserCircle,
  Buildings,
  ShieldCheck,
  CurrencyDollar,
  Users,
} from '@phosphor-icons/react';
import { toast } from 'sonner';

const AuditLogs = () => {
  const { isAdmin } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    action: 'all',
    resource_type: 'all',
  });

  useEffect(() => {
    fetchLogs();
  }, [filters]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = { limit: 200 };
      if (filters.action && filters.action !== 'all') params.action = filters.action;
      if (filters.resource_type && filters.resource_type !== 'all') params.resource_type = filters.resource_type;

      const response = await auditLogsAPI.getAll(params);
      setLogs(response.data);
    } catch (err) {
      toast.error('Failed to load audit logs');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('en-KE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getActionBadge = (action) => {
    const colors = {
      login: 'badge-success',
      login_2fa: 'badge-success',
      logout: 'badge-neutral',
      create: 'badge-success',
      update: 'badge-warning',
      delete: 'badge-danger',
      approve: 'badge-success',
      reject: 'badge-danger',
      freeze: 'badge-warning',
      unfreeze: 'badge-success',
    };

    const baseAction = action.split('_')[0];
    const className = colors[baseAction] || colors[action] || 'badge-neutral';

    return (
      <span className={className}>
        {action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
      </span>
    );
  };

  const getResourceIcon = (resourceType) => {
    switch (resourceType) {
      case 'user':
        return <UserCircle size={16} className="text-primary" />;
      case 'property':
        return <Buildings size={16} className="text-success" />;
      case 'verification':
        return <ShieldCheck size={16} className="text-warning" />;
      case 'transaction':
        return <CurrencyDollar size={16} className="text-accent" />;
      case 'tenant':
        return <Users size={16} className="text-primary" />;
      case 'auth':
        return <ShieldCheck size={16} className="text-success" />;
      default:
        return <FileText size={16} className="text-text-secondary" />;
    }
  };

  const filteredLogs = logs.filter(log =>
    log.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.resource_id?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAdmin) {
    return (
      <Card className="m-6">
        <CardContent className="p-12 text-center text-text-secondary">
          Access Denied. Only system administrators can view audit logs.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 fade-in" data-testid="audit-logs-page">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-heading font-bold text-text-primary">Audit Logs</h1>
        <p className="text-text-secondary mt-1">Track all system activities and changes</p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
              <Input
                placeholder="Search logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-surface-alt border-border"
                data-testid="audit-search-input"
              />
            </div>
            <Select value={filters.action} onValueChange={(v) => setFilters(f => ({ ...f, action: v }))}>
              <SelectTrigger className="w-full sm:w-48" data-testid="filter-action">
                <SelectValue placeholder="All Actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="login">Login</SelectItem>
                <SelectItem value="login_2fa">Login (2FA)</SelectItem>
                <SelectItem value="create_property">Create Property</SelectItem>
                <SelectItem value="update_property">Update Property</SelectItem>
                <SelectItem value="delete_property">Delete Property</SelectItem>
                <SelectItem value="approve_user">Approve User</SelectItem>
                <SelectItem value="freeze_user">Freeze User</SelectItem>
                <SelectItem value="approve_verification">Approve Verification</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.resource_type} onValueChange={(v) => setFilters(f => ({ ...f, resource_type: v }))}>
              <SelectTrigger className="w-full sm:w-48" data-testid="filter-resource">
                <SelectValue placeholder="All Resources" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Resources</SelectItem>
                <SelectItem value="auth">Authentication</SelectItem>
                <SelectItem value="user">Users</SelectItem>
                <SelectItem value="property">Properties</SelectItem>
                <SelectItem value="tenant">Tenants</SelectItem>
                <SelectItem value="transaction">Transactions</SelectItem>
                <SelectItem value="verification">Verifications</SelectItem>
                <SelectItem value="community">Communities</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Logs Table */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : filteredLogs.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <FileText size={48} className="mx-auto text-text-secondary mb-4" />
            <h3 className="text-lg font-medium text-text-primary">No logs found</h3>
            <p className="text-text-secondary mt-1">Try adjusting your filters</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="table-header">Timestamp</TableHead>
                  <TableHead className="table-header">User</TableHead>
                  <TableHead className="table-header">Action</TableHead>
                  <TableHead className="table-header">Resource</TableHead>
                  <TableHead className="table-header">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow key={log.log_id} data-testid={`audit-row-${log.log_id}`}>
                    <TableCell className="table-cell">
                      <span className="text-sm text-text-secondary font-mono">
                        {formatDate(log.created_at)}
                      </span>
                    </TableCell>
                    <TableCell className="table-cell">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-xs font-medium text-primary">
                            {log.user_email?.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-sm text-text-primary">{log.user_email}</span>
                      </div>
                    </TableCell>
                    <TableCell className="table-cell">
                      {getActionBadge(log.action)}
                    </TableCell>
                    <TableCell className="table-cell">
                      <div className="flex items-center gap-2">
                        {getResourceIcon(log.resource_type)}
                        <div>
                          <span className="text-sm text-text-primary capitalize">{log.resource_type}</span>
                          {log.resource_id && (
                            <p className="text-xs text-text-secondary font-mono">{log.resource_id}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="table-cell">
                      {log.details && Object.keys(log.details).length > 0 ? (
                        <code className="text-xs bg-surface-alt px-2 py-1 rounded">
                          {JSON.stringify(log.details)}
                        </code>
                      ) : (
                        <span className="text-text-secondary">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AuditLogs;
