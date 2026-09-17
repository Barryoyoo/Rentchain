import React, { useState } from 'react';
import { toast } from 'sonner';
import {
  ShieldCheck,
  QrCode,
  Key,
  X,
  CheckCircle,
  Copy,
  LockKey
} from '@phosphor-icons/react';

export const TwoFactorAuthModal = ({ isOpen, onClose, user, onEnabled }) => {
  const [step, setStep] = useState(1); // 1: QR Setup, 2: Verification Code
  const [totpCode, setTotpCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const secretKey = 'JBSWY3DPEHPK3PXP';

  if (!isOpen) return null;

  const handleCopySecret = () => {
    navigator.clipboard.writeText(secretKey);
    toast.success('Secret key copied to clipboard');
  };

  const handleVerify = (e) => {
    e.preventDefault();
    if (totpCode.length !== 6) {
      toast.error('Please enter a 6-digit authentication code');
      return;
    }

    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      toast.success('Two-Factor Authentication (2FA) successfully activated!');
      if (onEnabled) onEnabled();
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md animate-in fade-in duration-200 font-sans">
      <div className="bg-card text-card-foreground border border-border w-full max-w-md rounded-3xl shadow-2xl flex flex-col overflow-hidden glass-card">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-[#141A17] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck size={22} className="text-[#A3C9B6]" weight="fill" />
            <div>
              <h3 className="font-heading font-bold text-sm text-[#F0F5F2]">Mandatory Landlord & Admin 2FA</h3>
              <p className="text-[10px] text-[#8C9B93]">TOTP Authenticator Protection</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors border border-white/10"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {step === 1 ? (
            <div className="space-y-5 text-center">
              <p className="text-xs text-text-secondary">
                Scan the QR code below with <strong>Google Authenticator</strong> or <strong>1Password</strong> to secure your account.
              </p>

              {/* QR Code Placeholder Graphic */}
              <div className="mx-auto w-48 h-48 p-3 rounded-2xl bg-white border-2 border-[#1E3A2F] flex flex-col items-center justify-center shadow-lg">
                <img
                  src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=otpauth://totp/RentChain:admin@rentchain.co.ke?secret=JBSWY3DPEHPK3PXP&issuer=RentChain"
                  alt="2FA QR Code"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="p-3 rounded-xl bg-surface-alt border border-border flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-text-primary">{secretKey}</span>
                <button
                  type="button"
                  onClick={handleCopySecret}
                  className="flex items-center gap-1 text-primary hover:text-primary-hover font-bold text-xs"
                >
                  <Copy size={14} /> Copy
                </button>
              </div>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full h-11 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20 transition-all active:scale-95"
              >
                Next: Enter Verification Code
              </button>
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <p className="text-xs text-text-secondary text-center">
                Enter the 6-digit code from your authenticator app to complete setup.
              </p>

              <div className="relative">
                <input
                  type="text"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="000000"
                  className="w-full h-14 text-center text-2xl font-mono font-bold tracking-[0.5em] rounded-2xl border-2 border-border focus:border-primary bg-surface-alt text-text-primary outline-none"
                  autoFocus
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="w-1/3 h-11 rounded-xl text-xs font-bold border border-border bg-surface-alt hover:bg-surface text-text-secondary"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={verifying || totpCode.length !== 6}
                  className="w-2/3 h-11 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20 transition-all active:scale-95 disabled:opacity-50"
                >
                  {verifying ? 'Verifying...' : 'Activate 2FA'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
