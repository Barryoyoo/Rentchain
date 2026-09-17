import React, { useState, useMemo } from 'react';
import { ShieldCheck, SealCheck, CheckCircle, Warning, Sparkle, Buildings } from '@phosphor-icons/react';

export const HostVerificationCalculator = () => {
  const [hasTitleDeed, setHasTitleDeed] = useState(true);
  const [hasTenancyHistory, setHasTenancyHistory] = useState(true);
  const [has360Tour, setHas360Tour] = useState(true);
  const [hasZeroBrokerCompliance, setHasZeroBrokerCompliance] = useState(true);
  const [responseTimeMin, setResponseTimeMin] = useState(15);

  const verification = useMemo(() => {
    let score = 0;
    if (hasTitleDeed) score += 35;
    if (hasTenancyHistory) score += 25;
    if (has360Tour) score += 20;
    if (hasZeroBrokerCompliance) score += 15;
    if (responseTimeMin <= 30) score += 5;

    let tier = 'Verified Host';
    let badgeColor = 'text-primary';
    let bgBadge = 'bg-primary/10 border-primary/20';

    if (score >= 90) {
      tier = 'Platinum Landlord / Verified Partner';
      badgeColor = 'text-emerald-700 dark:text-emerald-300';
      bgBadge = 'bg-emerald-500/10 border-emerald-500/30';
    } else if (score >= 75) {
      tier = 'Gold Verified Host';
      badgeColor = 'text-amber-700 dark:text-amber-300';
      bgBadge = 'bg-amber-500/10 border-amber-500/30';
    }

    return { score, tier, badgeColor, bgBadge };
  }, [hasTitleDeed, hasTenancyHistory, has360Tour, hasZeroBrokerCompliance, responseTimeMin]);

  return (
    <div className="bg-card text-card-foreground border border-border rounded-3xl p-6 sm:p-8 shadow-xl glass-card font-sans">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border">
        <div className="w-11 h-11 rounded-2xl bg-[#1E3A2F] border border-[#2D5A47] flex items-center justify-center text-[#A3C9B6]">
          <ShieldCheck size={24} weight="duotone" />
        </div>
        <div>
          <h3 className="font-heading font-black text-lg text-text-primary">Agency & Host Verification Calculator</h3>
          <p className="text-xs text-text-secondary">Evaluate property credibility score and fraud prevention tier</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Checklist */}
        <div className="space-y-3">
          <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-alt border border-border cursor-pointer hover:border-primary/40 transition-colors">
            <input
              type="checkbox"
              checked={hasTitleDeed}
              onChange={(e) => setHasTitleDeed(e.target.checked)}
              className="w-4 h-4 rounded text-primary focus:ring-primary accent-primary"
            />
            <div className="flex-1">
              <p className="text-xs font-bold text-text-primary">Official Land Registry (LR) Title Deed Verification</p>
              <p className="text-[10px] text-text-secondary">Cross-referenced against government land registry database (+35 Pts)</p>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-alt border border-border cursor-pointer hover:border-primary/40 transition-colors">
            <input
              type="checkbox"
              checked={hasTenancyHistory}
              onChange={(e) => setHasTenancyHistory(e.target.checked)}
              className="w-4 h-4 rounded text-primary focus:ring-primary accent-primary"
            />
            <div className="flex-1">
              <p className="text-xs font-bold text-text-primary">M-Pesa Verified Tenancy & Payment Track Record</p>
              <p className="text-[10px] text-text-secondary">Audited digital receipts and rent history on RentChain (+25 Pts)</p>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-alt border border-border cursor-pointer hover:border-primary/40 transition-colors">
            <input
              type="checkbox"
              checked={has360Tour}
              onChange={(e) => setHas360Tour(e.target.checked)}
              className="w-4 h-4 rounded text-primary focus:ring-primary accent-primary"
            />
            <div className="flex-1">
              <p className="text-xs font-bold text-text-primary">360° Walkthrough Video Inspection</p>
              <p className="text-[10px] text-text-secondary">Proof-of-space layout and interior verified (+20 Pts)</p>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-alt border border-border cursor-pointer hover:border-primary/40 transition-colors">
            <input
              type="checkbox"
              checked={hasZeroBrokerCompliance}
              onChange={(e) => setHasZeroBrokerCompliance(e.target.checked)}
              className="w-4 h-4 rounded text-primary focus:ring-primary accent-primary"
            />
            <div className="flex-1">
              <p className="text-xs font-bold text-text-primary">Zero Broker Fee Direct Owner Compliance</p>
              <p className="text-[10px] text-text-secondary">No unauthorized middleman charges (+15 Pts)</p>
            </div>
          </label>
        </div>

        {/* Score Card */}
        <div className="p-6 rounded-2xl bg-[#141A17] text-white border border-[#2D5A47] flex flex-col justify-between shadow-lg">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A3C9B6] flex items-center gap-1">
                <SealCheck size={16} weight="fill" /> Verification Score
              </span>
              <span className="text-xs font-mono font-bold text-white/80">{verification.score}/100</span>
            </div>

            <div className="text-center py-4 border-y border-white/10 my-4">
              <p className="text-4xl font-heading font-black text-white">{verification.score}%</p>
              <p className="text-xs font-bold text-[#A3C9B6] mt-1">{verification.tier}</p>
            </div>

            <div className="space-y-2 text-xs text-[#D0DDD5]">
              <div className="flex items-center gap-2">
                <CheckCircle size={14} className="text-[#A3C9B6]" weight="fill" />
                <span>Watermarked Digital Lease Guarantee Enabled</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle size={14} className="text-[#A3C9B6]" weight="fill" />
                <span>M-Pesa Escrow Payout Protection Active</span>
              </div>
            </div>
          </div>

          <p className="text-[10px] text-[#8C9B93] mt-4 italic">
            Listings with 80%+ Verification Score achieve 3.4x higher tenant conversion on RentChain Kenya.
          </p>
        </div>
      </div>
    </div>
  );
};
