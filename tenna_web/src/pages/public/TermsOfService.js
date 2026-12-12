import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { FileText, ArrowLeft, ShieldCheck, Scales, CheckCircle } from '@phosphor-icons/react';

function TermsSection({ title, children }) {
  return (
    <div className="mb-10">
      <h2 className="text-xl font-heading font-black text-text-primary mb-4 border-b border-border pb-2 flex items-center gap-2">
        {title}
      </h2>
      <div className="text-text-secondary text-sm leading-relaxed space-y-3">{children}</div>
    </div>
  );
}

export default function TermsOfService() {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <div className="min-h-screen bg-background font-sans">
      <nav className="sticky top-0 z-50 glass-header px-4 py-4 flex items-center gap-4 border-b border-border">
        <Link to="/" className="flex items-center gap-2 text-text-secondary hover:text-primary transition-colors text-sm font-bold">
          <ArrowLeft size={18} /> Back to Home
        </Link>
        <span className="flex-1 text-center font-heading font-black text-text-primary text-lg">Tenna Kenya</span>
        <Scales size={22} className="text-primary" weight="duotone" />
      </nav>

      {/* Hero */}
      <div className="bg-surface border-b border-border py-16 text-center px-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-wider mb-4">
          <ShieldCheck size={16} weight="bold" /> Legal & Platform Agreement
        </div>
        <h1 className="text-4xl md:text-5xl font-heading font-black text-text-primary mb-4">Terms of Service</h1>
        <p className="text-text-secondary max-w-2xl mx-auto text-base">
          These terms govern your access to and use of Tenna Kenya's rental, property management, and short-stay accommodation platform.
        </p>
        <p className="text-xs text-text-secondary/60 mt-4 font-bold uppercase tracking-widest">Effective Date: October 2026</p>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-16">
        <TermsSection title="1. Agreement to Terms">
          <p>
            By creating an account, browsing listings, or using any services provided by Tenna Technologies Kenya Ltd ("Tenna", "we", "our", or "us"), you agree to be bound by these Terms of Service and our Privacy Policy. If you do not agree, you must not use our platform.
          </p>
          <p>
            You must be at least <strong>18 years of age</strong> and have the legal capacity to enter into binding lease contracts under the Laws of Kenya to register an account or initiate rental bookings.
          </p>
        </TermsSection>

        <TermsSection title="2. Platform Role & Nature of Services">
          <p>
            Tenna provides a digital ecosystem connecting verified landlords, property management agencies, tenants, and short-stay guests. 
          </p>
          <ul className="list-disc list-inside space-y-2 pl-4">
            <li>Tenna provides automated lease drafting, property listings verification, digital inventory move-in checklists, and M-Pesa payment facilitation.</li>
            <li>Unless explicitly specified, Tenna acts as a technology intermediary and digital escrow facilitator; the primary tenancy agreement remains directly between the Property Owner/Landlord and the Tenant.</li>
            <li>Physical premises, safety certificates, and condition of properties remain the responsibility of the registered property owner or managing agency.</li>
          </ul>
        </TermsSection>

        <TermsSection title="3. User Accounts & Security">
          <p>
            You agree to provide true, accurate, current, and complete information during registration. You are responsible for safeguarding your login credentials and two-factor authentication (2FA) devices.
          </p>
          <p>
            Any unauthorized use of your account must be reported immediately to <a href="mailto:security@tenna.co.ke" className="text-primary hover:underline font-semibold">security@tenna.co.ke</a>. Tenna reserves the right to suspend or terminate accounts found violating our policies or attempting fraudulent activity.
          </p>
        </TermsSection>

        <TermsSection title="4. Payments, Escrow & Fees">
          <p>
            All financial transactions for monthly rent, security deposits, and short-stay bookings on Tenna are conducted in Kenya Shillings (KES) via licensed payment rails including Safaricom M-Pesa.
          </p>
          <ul className="list-disc list-inside space-y-2 pl-4">
            <li><strong>Zero Hidden Fees:</strong> Tenna maintains complete fee transparency. Every payment screen provides an itemized breakdown of base rent, service charges, utility deposits, and platform processing fees prior to transaction approval.</li>
            <li><strong>Digital Escrow:</strong> Tenant security deposits and initial BnB payments may be held in safeguarded partner escrow accounts until move-in condition verification is confirmed via our digital checklist.</li>
            <li><strong>Physical Services Exemption:</strong> In compliance with Apple and Google Play policies, all payments processed through Tenna represent real-world physical leases, physical property access, and on-premises maintenance consumed outside the digital software.</li>
          </ul>
        </TermsSection>

        <TermsSection title="5. User-Generated Content & Code of Conduct">
          <p>
            Tenna maintains a zero-tolerance policy against objectionable, abusive, or fraudulent content. Users posting property reviews, maintenance requests, or community notices agree not to:
          </p>
          <ul className="list-disc list-inside space-y-1.5 pl-4">
            <li>Publish false, defamatory, or misleading information about properties or individuals.</li>
            <li>Harass, intimidate, or discriminate against other users based on race, gender, religion, or origin.</li>
            <li>Post spam, unlicensed copyrighted photographs, or unauthorized contact information.</li>
          </ul>
          <p>
            Users can flag inappropriate content or block abusive users directly in the app. Reported content is reviewed by our safety team within 24 hours. Contact: <a href="mailto:moderation@tenna.co.ke" className="text-primary hover:underline font-semibold">moderation@tenna.co.ke</a>.
          </p>
        </TermsSection>

        <TermsSection title="6. Account Termination & Data Deletion">
          <p>
            You may terminate your account at any time through our in-app settings (<em>Settings &rarr; Account &rarr; Delete Account Permanently</em>) or by emailing <a href="mailto:privacy@tenna.co.ke" className="text-primary hover:underline font-semibold">privacy@tenna.co.ke</a>.
          </p>
          <p>
            Upon account deletion, personal credentials and active sessions are erased immediately. Transactional records and concluded lease agreements are retained for the statutory period required by the Kenya Revenue Authority (KRA) and tenancy laws.
          </p>
        </TermsSection>

        <TermsSection title="7. Intellectual Property">
          <p>
            All branding, logos, platform designs, code, and documentation are the exclusive intellectual property of Tenna Technologies Kenya Ltd. All typography (Google Fonts) and iconography are utilized under open-source licenses (SIL OFL / MIT).
          </p>
        </TermsSection>

        <TermsSection title="8. Governing Law & Dispute Resolution">
          <p>
            These Terms of Service are governed by and construed in accordance with the <strong>Laws of the Republic of Kenya</strong>. Any disputes arising under these terms shall be subject to amicable conciliation, failing which they shall be referred to arbitration under the Nairobi Centre for International Arbitration (NCIA) rules.
          </p>
        </TermsSection>

        <TermsSection title="9. Contact Details">
          <div className="glass-panel rounded-2xl p-6 mt-4 space-y-2 border border-border bg-surface">
            <p><strong>Tenna Technologies Kenya Ltd</strong></p>
            <p>Official Legal Inquiries: <a href="mailto:legal@tenna.co.ke" className="text-primary hover:underline">legal@tenna.co.ke</a></p>
            <p>Customer Support: <a href="mailto:support@tenna.co.ke" className="text-primary hover:underline">support@tenna.co.ke</a> | Phone: +254 791 087 502</p>
            <p>Physical Location: Nairobi, Kenya</p>
          </div>
        </TermsSection>
      </div>

      <PublicFooter />
    </div>
  );
}
