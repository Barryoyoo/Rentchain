import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/button';
import { Clock, SignOut, ShieldCheck, ArrowClockwise } from '@phosphor-icons/react';

const PendingApproval = () => {
  const { user, logout, checkAuth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.status !== 'pending') return;

    const intervalId = setInterval(() => {
      checkAuth();
    }, 5000);

    return () => clearInterval(intervalId);
  }, [user, checkAuth]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface-alt rounded-2xl shadow-xl overflow-hidden border border-border">
        {/* Header */}
        <div className="bg-primary/5 p-8 text-center border-b border-border relative overflow-hidden">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 relative z-10">
            <Clock size={40} className="text-primary animate-pulse" weight="fill" />
          </div>
          <h1 className="text-2xl font-heading font-bold text-text-primary mb-2 relative z-10">Account Pending</h1>
          <p className="text-text-secondary relative z-10">Awaiting Administrator Approval</p>

          {/* Decorative shapes */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -mr-10 -mt-10"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-primary/10 rounded-full blur-xl -ml-8 -mb-8"></div>
        </div>

        {/* Body */}
        <div className="p-8 space-y-6">
          <p className="text-center text-text-secondary leading-relaxed">
            Hello <span className="font-semibold text-text-primary">{user?.name || 'Agent'}</span>,
            your account has been successfully created and is currently under review by our administration team.
          </p>

          <div className="bg-background rounded-lg p-4 border border-border flex items-start gap-4">
            <ShieldCheck size={24} className="text-primary mt-1 shrink-0" />
            <div>
              <h3 className="font-medium text-text-primary text-sm mb-1">Why is this required?</h3>
              <p className="text-xs text-text-secondary">
                To maintain the highest security standards on the RentChain platform, all agent accounts must be manually verified to ensure data isolation and safety.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 mt-2 text-text-secondary">
            <ArrowClockwise size={14} className="animate-spin" />
            <span className="text-xs italic">Automatically checking for approval...</span>
          </div>

          {/* Action */}
          <Button
            className="w-full bg-surface hover:bg-surface-hover text-text-primary border border-border mt-4"
            onClick={handleLogout}
          >
            <SignOut size={18} className="mr-2" />
            Logout & Return Later
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PendingApproval;
