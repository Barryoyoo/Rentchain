import React, { useState } from 'react';
import { ShieldCheck, CurrencyDollar, X, Warning, CheckCircle, ArrowRight } from '@phosphor-icons/react';
import { toast } from 'sonner';
import axios from 'axios';
import { getBackendURL } from '../../services/client';

const BACKEND_URL = getBackendURL();

export const DepositEscrowModal = ({ isOpen, onClose, booking, onUpdated }) => {
  const [claimAmount, setClaimAmount] = useState('');
  const [claimReason, setClaimReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showClaimForm, setShowClaimForm] = useState(false);

  if (!isOpen || !booking) return null;

  const depositAmount = Number(booking.deposit_amount || 5000);

  const handleReleaseFull = async () => {
    try {
      setSubmitting(true);
      const res = await axios.post(`${BACKEND_URL}/api/bookings/escrow/release`, {
        booking_id: booking.booking_id || booking._id,
        amount: depositAmount,
        guest_phone: booking.phone || booking.guest_phone,
        refund_method: 'M-Pesa B2C Instant'
      }, { withCredentials: true });

      toast.success(res.data?.message || 'Deposit refunded to guest via M-Pesa!');
      if (onUpdated) onUpdated();
      onClose();
    } catch {
      toast.error('Failed to release deposit');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyClaim = async (e) => {
    e.preventDefault();
    if (!claimAmount || Number(claimAmount) <= 0) {
      toast.error('Please enter a valid deduction amount');
      return;
    }

    try {
      setSubmitting(true);
      const res = await axios.post(`${BACKEND_URL}/api/bookings/escrow/claim`, {
        booking_id: booking.booking_id || booking._id,
        deduction_amount: Number(claimAmount),
        damage_description: claimReason || 'Stained upholstery / repair deduction'
      }, { withCredentials: true });

      toast.success(res.data?.message || 'Damage claim filed and deducted from deposit');
      if (onUpdated) onUpdated();
      onClose();
    } catch {
      toast.error('Failed to file claim');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
      <div className="bg-card text-card-foreground border border-border w-full max-w-md rounded-3xl shadow-2xl overflow-hidden glass-card">
        {/* Header */}
        <div className="px-6 py-5 bg-[#141A17] border-b border-[#222E27] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 flex items-center justify-center text-amber-400">
              <CurrencyDollar size={22} weight="duotone" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#F0F5F2]">Security Deposit Escrow</h3>
              <p className="text-xs text-[#A3C9B6]">{booking.guest_name || 'Guest Stay Reservation'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white/80 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 text-xs font-sans">
          <div className="p-4 rounded-2xl bg-surface-alt border border-border text-center space-y-1">
            <span className="text-[11px] font-bold text-text-secondary uppercase">Held Escrow Balance</span>
            <div className="text-2xl font-black text-text-primary">
              KES {depositAmount.toLocaleString()}
            </div>
            <p className="text-[10px] text-text-secondary">Protected by RentChain Trust Escrow</p>
          </div>

          {!showClaimForm ? (
            <div className="space-y-3 pt-2">
              <button
                onClick={handleReleaseFull}
                disabled={submitting}
                className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 active:scale-95 transition-all disabled:opacity-50"
              >
                <CheckCircle size={18} weight="fill" />
                <span>{submitting ? 'Processing M-Pesa Refund...' : 'Release Full Deposit via M-Pesa'}</span>
              </button>

              <button
                onClick={() => setShowClaimForm(true)}
                className="w-full h-11 rounded-2xl bg-surface-alt border border-border text-rose-600 font-bold hover:bg-rose-500/10 transition-all flex items-center justify-center gap-2"
              >
                <Warning size={16} weight="bold" />
                <span>File Damage Claim / Partial Deduction</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleApplyClaim} className="space-y-3 pt-1 border-t border-border">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-text-secondary uppercase">Deduction Amount (KES)</label>
                <input
                  type="number"
                  placeholder="e.g. 1500"
                  max={depositAmount}
                  value={claimAmount}
                  onChange={(e) => setClaimAmount(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-border bg-surface-alt text-text-primary text-xs outline-none focus:border-rose-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-text-secondary uppercase">Reason & Description</label>
                <input
                  type="text"
                  placeholder="e.g. Broken coffee maker / stained linen replacement"
                  value={claimReason}
                  onChange={(e) => setClaimReason(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-border bg-surface-alt text-text-primary text-xs outline-none focus:border-rose-500"
                  required
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowClaimForm(false)}
                  className="flex-1 py-2.5 rounded-xl bg-surface-alt border border-border text-text-secondary font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-bold shadow-md shadow-rose-600/20 active:scale-95 transition-all"
                >
                  {submitting ? 'Applying...' : 'Apply Deduction'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
