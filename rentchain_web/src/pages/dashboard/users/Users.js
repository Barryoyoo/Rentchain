import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { usersAPI } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import {
  UsersThree,
  MagnifyingGlass,
  DotsThree,
  CheckCircle,
  XCircle,
  Snowflake,
  Trash,
  UserCircle,
  ShieldCheck,
  User as UserIcon,
  Eye,
  Key,
} from '@phosphor-icons/react';
import { toast } from 'sonner';

const Users = () => {
  const { isAdmin, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: 'all',
    role: 'all',
  });
  const [actionDialog, setActionDialog] = useState({ open: false, user: null, action: null });
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    fetchUsers();
  }, [filters]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.status && filters.status !== 'all') params.status = filters.status;
      if (filters.role && filters.role !== 'all') params.role = filters.role;
      
      const response = await usersAPI.getAll(params);
      setUsers(response.data);
    } catch (err) {
      toast.error('Failed to load users');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async () => {
    try {
      switch (actionDialog.action) {
        case 'approve':
          await usersAPI.approve(actionDialog.user.user_id);
          toast.success('User approved successfully');
          break;
        case 'freeze':
          await usersAPI.freeze(actionDialog.user.user_id);
          toast.success('User frozen successfully');
          break;
        case 'unfreeze':
          await usersAPI.unfreeze(actionDialog.user.user_id);
          toast.success('User unfrozen successfully');
          break;
        case 'delete':
          await usersAPI.delete(actionDialog.user.user_id);
          toast.success('User deleted successfully');
          break;
        case 'reset_password':
          if (!newPassword || newPassword.length < 6) return toast.error('Password must be at least 6 characters');
          await usersAPI.forcePasswordReset(actionDialog.user.user_id, newPassword);
          toast.success('Password forcefully reset successfully');
          break;
        default:
          break;
      }
      setActionDialog({ open: false, user: null, action: null });
      setNewPassword('');
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Action failed');
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await usersAPI.updateRole(userId, newRole);
      toast.success(`Role updated to ${newRole}`);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update role');
    }
  };

  const filteredUsers = users.filter(user =>
    user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return <span className="badge-success">Active</span>;
      case 'pending':
        return <span className="badge-warning">Pending</span>;
      case 'frozen':
        return <span className="badge-danger">Frozen</span>;
      case 'deleted':
        return <span className="badge-neutral">Deleted</span>;
      default:
        return <span className="badge-neutral">{status}</span>;
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin':
        return <ShieldCheck size={16} className="text-primary" weight="fill" />;
      case 'agent':
        return <UserCircle size={16} className="text-success" />;
      default:
        return <UserIcon size={16} className="text-text-secondary" />;
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-KE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (!isAdmin) {
    return (
      <Card className="m-6">
        <CardContent className="p-12 text-center text-text-secondary">
          You don't have permission to view this administrative page.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 fade-in" data-testid="users-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-text-primary">User Management</h1>
          <p className="text-text-secondary mt-1">Manage users, roles, and approvals</p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-surface-alt border-border"
                data-testid="user-search-input"
              />
            </div>
            <Select value={filters.role} onValueChange={(v) => setFilters(f => ({ ...f, role: v }))}>
              <SelectTrigger className="w-full sm:w-40" data-testid="filter-role">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="agent">Agent</SelectItem>
                <SelectItem value="guest">Guest</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.status} onValueChange={(v) => setFilters(f => ({ ...f, status: v }))}>
              <SelectTrigger className="w-full sm:w-40" data-testid="filter-user-status">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="frozen">Frozen</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : filteredUsers.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <UsersThree size={48} className="mx-auto text-text-secondary mb-4" />
            <h3 className="text-lg font-medium text-text-primary">No users found</h3>
            <p className="text-text-secondary mt-1">Try adjusting your filters</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="table-header">User</TableHead>
                  <TableHead className="table-header">Role</TableHead>
                  <TableHead className="table-header">Status</TableHead>
                  <TableHead className="table-header">2FA</TableHead>
                  <TableHead className="table-header">Joined</TableHead>
                  <TableHead className="table-header text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.user_id} data-testid={`user-row-${user.user_id}`}>
                    <TableCell className="table-cell">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-primary font-medium">
                            {user.name?.charAt(0) || 'U'}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-text-primary">{user.name}</p>
                          <p className="text-xs text-text-secondary">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="table-cell">
                      <div className="flex items-center gap-2">
                        {getRoleIcon(user.role)}
                        <Select 
                          value={user.role} 
                          onValueChange={(v) => handleRoleChange(user.user_id, v)}
                          disabled={user.user_id === currentUser?.user_id || user.role === 'admin'}
                        >
                          <SelectTrigger className="w-28 h-8" data-testid={`role-select-${user.user_id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="guest">Guest</SelectItem>
                            <SelectItem value="tenant">Tenant</SelectItem>
                            <SelectItem value="agent">Agent</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </TableCell>
                    <TableCell className="table-cell">
                      {getStatusBadge(user.status)}
                    </TableCell>
                    <TableCell className="table-cell">
                      {user.has_2fa ? (
                        <span className="badge-success flex items-center gap-1 w-fit">
                          <ShieldCheck size={14} /> Enabled
                        </span>
                      ) : (
                        <span className="text-text-secondary text-sm">Disabled</span>
                      )}
                    </TableCell>
                    <TableCell className="table-cell text-sm text-text-secondary">
                      {formatDate(user.created_at)}
                    </TableCell>
                    <TableCell className="table-cell text-right">
                      {user.user_id !== currentUser?.user_id && user.role !== 'admin' && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" data-testid={`user-actions-${user.user_id}`}>
                              <DotsThree size={20} weight="bold" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {user.status === 'pending' && (
                              <DropdownMenuItem 
                                onClick={() => setActionDialog({ open: true, user, action: 'approve' })}
                                data-testid={`approve-user-${user.user_id}`}
                              >
                                <CheckCircle size={16} className="mr-2 text-success" />
                                Approve
                              </DropdownMenuItem>
                            )}
                            {user.status === 'active' && (
                              <DropdownMenuItem 
                                onClick={() => setActionDialog({ open: true, user, action: 'freeze' })}
                                data-testid={`freeze-user-${user.user_id}`}
                              >
                                <Snowflake size={16} className="mr-2 text-blue-500" />
                                Freeze Account
                              </DropdownMenuItem>
                            )}
                            {user.status === 'frozen' && (
                              <DropdownMenuItem 
                                onClick={() => setActionDialog({ open: true, user, action: 'unfreeze' })}
                                data-testid={`unfreeze-user-${user.user_id}`}
                              >
                                <CheckCircle size={16} className="mr-2 text-success" />
                                Unfreeze Account
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              onClick={() => setActionDialog({ open: true, user, action: 'delete' })}
                              className="text-danger"
                              data-testid={`delete-user-${user.user_id}`}
                            >
                              <Trash size={16} className="mr-2" />
                              Delete Account
                            </DropdownMenuItem>
                            {currentUser?.role === 'superadmin' && (
                              <DropdownMenuItem 
                                onClick={() => setActionDialog({ open: true, user, action: 'reset_password' })}
                                data-testid={`reset-password-user-${user.user_id}`}
                              >
                                <Key size={16} className="mr-2 text-warning" />
                                Force Reset Password
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Action Confirmation Dialog */}
      <Dialog open={actionDialog.open} onOpenChange={(open) => setActionDialog({ open, user: null, action: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog.action === 'approve' && 'Approve User'}
              {actionDialog.action === 'freeze' && 'Freeze Account'}
              {actionDialog.action === 'unfreeze' && 'Unfreeze Account'}
              {actionDialog.action === 'delete' && 'Delete Account'}
              {actionDialog.action === 'reset_password' && 'Force Password Reset'}
            </DialogTitle>
            <DialogDescription>
              {actionDialog.action === 'approve' && 'This will activate the user account and grant them access based on their role.'}
              {actionDialog.action === 'freeze' && 'This will temporarily disable the user account. They will not be able to log in.'}
              {actionDialog.action === 'unfreeze' && 'This will reactivate the user account and restore their access.'}
              {actionDialog.action === 'delete' && 'This will permanently mark the account as deleted. The user will not be able to access the platform.'}
              {actionDialog.action === 'reset_password' && `You are forcing a password change for ${actionDialog.user?.name}.`}
            </DialogDescription>
          </DialogHeader>
          <div className="p-4 bg-surface-alt rounded-lg">
            <p className="text-sm"><strong>User:</strong> {actionDialog.user?.name}</p>
            <p className="text-sm mt-1"><strong>Email:</strong> {actionDialog.user?.email}</p>
            <p className="text-sm mt-1"><strong>Current Status:</strong> {actionDialog.user?.status}</p>
            {actionDialog.action === 'reset_password' && (
              <div className="mt-4">
                <Input 
                  type="text" 
                  placeholder="Enter new temp password" 
                  value={newPassword} 
                  onChange={(e) => setNewPassword(e.target.value)} 
                  className="bg-background"
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setActionDialog({ open: false, user: null, action: null });
              setNewPassword('');
            }}>
              Cancel
            </Button>
            <Button 
              className={
                actionDialog.action === 'approve' || actionDialog.action === 'unfreeze'
                  ? 'bg-success hover:bg-success/90 text-white' 
                  : actionDialog.action === 'reset_password' ? 'bg-warning hover:bg-warning/90 text-white' : 'bg-danger hover:bg-danger/90 text-white'
              }
              onClick={handleAction}
              data-testid="confirm-user-action-btn"
            >
              {actionDialog.action === 'approve' && 'Approve User'}
              {actionDialog.action === 'freeze' && 'Freeze Account'}
              {actionDialog.action === 'unfreeze' && 'Unfreeze Account'}
              {actionDialog.action === 'delete' && 'Delete Account'}
              {actionDialog.action === 'reset_password' && 'Submit New Password'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Users;
