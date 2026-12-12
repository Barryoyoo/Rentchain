import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { ArrowLeft, CurrencyCircleDollar, ShieldCheck, Clock, CheckCircle } from '@phosphor-icons/react';

function RefundSection({ title, children }) {
  return (
    <div className="mb-10">
      <h2 className="text-xl font-heading font-black text-text-primary mb-4 border-b border-border pb-2">
        {title}
      </h2>
      <div className="text-text-secondary text-sm leading-relaxed space-y-3">{children}</div>
    </div>
  );
}

export default function RefundPolicy() {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <div className="min-h-screen bg-background font-sans">
      <nav className="sticky top-0 z-50 glass-header px-4 py-4 flex items-center gap-4 border-b border-border">
        <Link to="/" className="flex items-center gap-2 text-text-secondary hover:text-primary transition-colors text-sm font-bold">
          <ArrowLeft size={18} /> Back to Home
        </Link>
        <span className="flex-1 text-center font-heading font-black text-text-primary text-lg">Tenna Kenya</span>
        <CurrencyCircleDollar size={22} className="text-primary" weight="duotone" />
      </nav>

      {/* Hero */}
      <div className="bg-surface border-b border-border py-16 text-center px-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-wider mb-4">
          <ShieldCheck size={16} weight="bold" /> Consumer Protection & Fair Refunds
        </div>
        <h1 className="text-4xl md:text-5xl font-heading font-black text-text-primary mb-4">Refund & Cancellation Policy</h1>
        <p className="text-text-secondary max-w-2xl mx-auto text-base">
          Transparent guidelines for rental security deposit returns, short-stay accommodation cancellations, and payment reversals.
        </p>
        <p className="text-xs text-text-secondary/60 mt-4 font-bold uppercase tracking-widest">Effective Date: October 2026</p>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-16">
        <RefundSection title="1. Overview & Commitment to Fairness">
          <p>
            At Tenna Kenya, we believe financial transparency is foundational to building trust between property owners, agencies, tenants, and short-stay guests. All payments processed via M-Pesa or bank transfer are backed by clear, fair refund guarantees.
          </p>
        </RefundSection>

        <RefundSection title="2. Long-Term Tenancy Security Deposits">
          <p>
            Security deposits paid by tenants for residential and commercial leases are protected through Tenna's escrow and verification protocol:
          </p>
          <ul className="list-disc list-inside space-y-2 pl-4">
            <li><strong>Move-In Documentation:</strong> At lease commencement, a digital move-in inspection checklist with photographic evidence is signed by both tenant and landlord on the Tenna platform.</li>
            <li><strong>Move-Out Inspection:</strong> Upon tenancy termination and vacating the premises, a joint move-out inspection is conducted within 7 days.</li>
            <li><strong>Full Deposit Return:</strong> If the unit is returned in its initial condition (fair wear and tear excepted) with zero outstanding utility bills, the deposit is refunded in full within <strong>14 business days</strong>.</li>
            <li><strong>Permissible Deductions:</strong> If repairs or unpaid utility bills are verified, the landlord must upload itemized contractor receipts. The remaining deposit balance is refunded immediately.</li>
          </ul>
        </RefundSection>

        <RefundSection title="3. Short-Stay & BnB Booking Cancellations">
          <p>
            For short-stay reservations, guest cancellations are categorized under our standardized tiered timeline:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-6">
            <div className="p-5 rounded-2xl border border-border bg-surface">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">Free Cancellation</span>
              <h3 className="text-lg font-black text-text-primary mt-1">100% Refund</h3>
              <p className="text-xs text-text-secondary mt-2">Cancellations submitted more than <strong>48 hours</strong> prior to designated check-in time.</p>
            </div>
            <div className="p-5 rounded-2xl border border-border bg-surface">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-500">Partial Refund</span>
              <h3 className="text-lg font-black text-text-primary mt-1">50% Refund</h3>
              <p className="text-xs text-text-secondary mt-2">Cancellations made between <strong>24 to 48 hours</strong> prior to designated check-in time.</p>
            </div>
            <div className="p-5 rounded-2xl border border-border bg-surface">
              <span className="text-xs font-bold uppercase tracking-wider text-red-500">Non-Refundable</span>
              <h3 className="text-lg font-black text-text-primary mt-1">0% Refund</h3>
              <p className="text-xs text-text-secondary mt-2">Cancellations submitted less than <strong>24 hours</strong> prior to check-in or no-shows.</p>
            </div>
          </div>
          <p className="text-xs text-text-secondary">
            *In the rare event that a property is materially misrepresented, inaccessible, or uninhabitable upon guest arrival, Tenna guarantees a 100% immediate refund and alternative stay assistance.
          </p>
        </RefundSection>

        <RefundSection title="4. Payment Reversals & Duplicate Transactions">
          <p>
            In the event of an accidental double M-Pesa prompt, overpayment, or incorrect paybill entry, our automated reconciliation engine detects duplicate transaction reference IDs.
          </p>
          <ul className="list-disc list-inside space-y-1.5 pl-4">
            <li>Duplicate payments are refunded back to the originating Safaricom M-Pesa mobile number within <strong>24 to 48 hours</strong> after verification.</li>
            <li>No penalty or processing charge is levied on verified accidental overpayments.</li>
          </ul>
        </RefundSection>

        <RefundSection title="5. Dispute Escalation & Claims">
          <p>
            If you believe a deposit was unjustly withheld or a cancellation refund was calculated incorrectly, you can open a dispute through our Resolution Team:
          </p>
          <div className="glass-panel rounded-2xl p-6 mt-4 space-y-2 border border-border bg-surface">
            <p><strong>Tenna Dispute Resolution Desk</strong></p>
            <p>Email: <a href="mailto:refunds@tenna.co.ke" className="text-primary hover:underline font-semibold">refunds@tenna.co.ke</a></p>
            <p>Direct Support Hotline: <a href="tel:+254791087502" className="text-primary hover:underline font-semibold">+254 791 087 502</a></p>
            <p className="text-xs text-text-secondary">All dispute cases are reviewed by an independent tenancy arbitration officer within 5 business days.</p>
          </div>
        </RefundSection>
      </div>

      <PublicFooter />
    </div>
  );
}
