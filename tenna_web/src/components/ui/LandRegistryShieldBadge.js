import React from 'react';
import { ShieldCheck, Certificate, WarningOctagon, LockKeyOpen, SealCheck } from '@phosphor-icons/react';

export const LandRegistryShieldBadge = ({
  lrNumber = 'NAIROBI/BLOCK 118/420',
  ownerVerified = true,
  className = ''
}) => {
  return (
    <div className={`rounded-2xl border border-[#2D5A47] bg-[#141A17] p-4 text-[#F0F5F2] shadow-xl relative overflow-hidden ${className}`}>
      {/* Background Watermark Stamp */}
      <div className="absolute -right-6 -bottom-6 pointer-events-none opacity-10 select-none">
        <SealCheck size={140} weight="duotone" className="text-[#A3C9B6]" />
      </div>

      <div className="flex items-start justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#1E3A2F] border border-[#3E6554] flex items-center justify-center text-[#A3C9B6] shrink-0">
            <Certificate size={22} weight="duotone" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#A3C9B6]">
                MINISTRY OF LANDS &bull; KENYA
              </span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[9px] font-mono font-bold">
                VERIFIED TITLE
              </span>
            </div>
            <p className="text-xs font-semibold text-white mt-0.5">
              Land Title: {lrNumber}
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="inline-flex items-center gap-1 text-[10px] text-[#8C9B93]">
            <ShieldCheck size={13} weight="fill" className="text-[#A3C9B6]" />
            Owner ID Verified
          </span>
        </div>
      </div>

      {/* Fraud & Subletting Shield Policy */}
      <div className="mt-3 pt-3 border-t border-[#23332B] flex items-center justify-between text-[11px] text-[#8C9B93]">
        <div className="flex items-center gap-1.5">
          <WarningOctagon size={14} className="text-amber-400 shrink-0" weight="fill" />
          <span>Anti-Subletting Clause Active: Direct landlord contract only</span>
        </div>
        <span className="text-[9px] font-mono text-[#A3C9B6] uppercase">Escrow Protected</span>
      </div>
    </div>
  );
};

export const ScamPreventionBanner = ({ className = '' }) => {
  return (
    <div className={`p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-200 flex items-start gap-3 ${className}`}>
      <div className="p-2 rounded-xl bg-amber-200/70 text-amber-900 dark:bg-amber-500/20 dark:text-amber-400 shrink-0 mt-0.5">
        <ShieldCheck size={20} weight="fill" />
      </div>
      <div className="flex-1 text-xs">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider text-[11px]">
            Tenna Anti-Fraud Shield
          </h4>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-200/80 text-amber-950 dark:bg-amber-500/20 dark:text-amber-300 font-bold">
            100% Free Viewings
          </span>
        </div>
        <p className="mt-1 text-amber-900/90 dark:text-amber-100/90 leading-relaxed text-[11px]">
          <strong>Security Warning:</strong> Never send viewing fees, deposit payments, or booking cash to personal phone numbers. All verified tenancy payments must be completed through Tenna's registered M-Pesa Paybill with instant cryptographic ledger receipts.
        </p>
      </div>
    </div>
  );
};
