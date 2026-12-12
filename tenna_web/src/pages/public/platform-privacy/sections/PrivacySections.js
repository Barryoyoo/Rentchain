import React from 'react';

export function PrivacySection({ title, children }) {
  return (
    <div className="mb-10">
      <h2 className="text-xl font-heading font-black text-text-primary mb-4 border-b border-border pb-2">{title}</h2>
      <div className="text-text-secondary text-sm leading-relaxed space-y-3">{children}</div>
    </div>
  );
}

export function PrivacyHero() {
  return (
    <div className="bg-surface border-b border-border py-20 text-center px-4">
      <h1 className="text-4xl md:text-5xl font-heading font-black text-text-primary mb-4">Privacy Policy</h1>
      <p className="text-text-secondary max-w-xl mx-auto text-lg">
        We are committed to protecting your personal data. This policy explains what we collect, how we use it, and your rights.
      </p>
      <p className="text-xs text-text-secondary/60 mt-4 font-bold uppercase tracking-widest">Last Updated: April 2025</p>
    </div>
  );
}

export function PrivacyContent() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-20">
      <PrivacySection title="1. Who We Are">
        <p>Tenna Kenya is a property management platform operating under Kenyan law. Our platform helps landlords, agents, and tenants manage rental properties digitally. Our registered place of business is Nairobi, Kenya.</p>
        <p>For privacy-related inquiries, contact us at: <a href="mailto:privacy@tenna.co.ke" className="text-primary hover:underline font-semibold">privacy@tenna.co.ke</a></p>
      </PrivacySection>

      <PrivacySection title="2. What Data We Collect">
        <p>We collect the following categories of personal data:</p>
        <ul className="list-disc list-inside space-y-2 pl-4">
          <li><strong>Account Data:</strong> Name, email address, phone number, national ID (for verification).</li>
          <li><strong>Property Data:</strong> Property addresses, title deed numbers, rental prices, unit configurations.</li>
          <li><strong>Tenant Data:</strong> Tenancy details, lease agreements, payment history.</li>
          <li><strong>Payment Data:</strong> M-Pesa transaction references (we do not store card numbers).</li>
          <li><strong>Usage Data:</strong> IP addresses, browser type, pages visited, timestamps — collected automatically via server logs.</li>
          <li><strong>Communication Data:</strong> Messages you send us via email or support channels.</li>
        </ul>
      </PrivacySection>

      <PrivacySection title="3. How We Use Your Data">
        <p>We use your data to:</p>
        <ul className="list-disc list-inside space-y-2 pl-4">
          <li>Provide and operate the Tenna platform.</li>
          <li>Facilitate lease agreements, billing, and payment processing.</li>
          <li>Send billing invoices and important service notifications via SMS or email.</li>
          <li>Verify the identity of agents and property owners.</li>
          <li>Improve platform performance and user experience.</li>
          <li>Comply with legal obligations under Kenyan law, including the Data Protection Act, 2019.</li>
        </ul>
      </PrivacySection>

      <PrivacySection title="4. Legal Basis for Processing">
        <p>We process your data under the following legal bases (as per the Kenya Data Protection Act, 2019):</p>
        <ul className="list-disc list-inside space-y-2 pl-4">
          <li><strong>Contractual necessity:</strong> To provide the services you have signed up for.</li>
          <li><strong>Legitimate interests:</strong> To improve our services and prevent fraud.</li>
          <li><strong>Legal obligation:</strong> To comply with regulations and court orders.</li>
          <li><strong>Consent:</strong> Where you have explicitly opted in to marketing communications.</li>
        </ul>
      </PrivacySection>

      <PrivacySection title="5. Data Sharing">
        <p>We do not sell your personal data. We may share it with:</p>
        <ul className="list-disc list-inside space-y-2 pl-4">
          <li><strong>Service Providers:</strong> Africa's Talking (SMS), Safaricom Daraja (M-Pesa), MongoDB Atlas (database hosting). These processors are bound by data processing agreements.</li>
          <li><strong>Landlords/Agents:</strong> Tenant data is shared only with the property owner managing that tenant's lease.</li>
          <li><strong>Law Enforcement:</strong> Where required by Kenyan law or a court order.</li>
        </ul>
      </PrivacySection>

      <PrivacySection title="6. Data Retention">
        <p>We retain your data for as long as your account is active. After account deletion, we retain minimal records for up to 7 years as required by Kenyan financial and tenancy regulations. You may request deletion of personal profile data at any time.</p>
      </PrivacySection>

      <PrivacySection title="7. Your Rights">
        <p>Under the Kenya Data Protection Act, 2019, you have the right to:</p>
        <ul className="list-disc list-inside space-y-2 pl-4">
          <li>Access the personal data we hold about you.</li>
          <li>Correct inaccurate or incomplete data.</li>
          <li>Request deletion of your personal data.</li>
          <li>Object to or restrict certain types of processing.</li>
          <li>Data portability — receive your data in a machine-readable format.</li>
          <li>Lodge a complaint with the Office of the Data Protection Commissioner (ODPC) Kenya.</li>
        </ul>
        <p>To exercise any of these rights, email us at <a href="mailto:privacy@tenna.co.ke" className="text-primary hover:underline font-semibold">privacy@tenna.co.ke</a>. We will respond within 14 working days.</p>
      </PrivacySection>

      <PrivacySection title="7.1 Account Deletion Policy (Google Play & App Store Compliance)">
        <div id="delete-account" className="p-4 rounded-xl border border-border bg-surface/50 space-y-3">
          <p className="font-semibold text-text-primary">How to Request Account & Data Deletion:</p>
          <ul className="list-disc list-inside space-y-1.5 pl-2">
            <li><strong>In-App Deletion:</strong> Inside the Tenna mobile app, navigate to <em>Settings &rarr; Account &rarr; Delete Account Permanently</em>. Confirming this action immediately revokes active sessions and permanently purges your account.</li>
            <li><strong>Web Deletion Request:</strong> You can submit a deletion request without the mobile app by emailing <a href="mailto:privacy@tenna.co.ke" className="text-primary underline font-medium">privacy@tenna.co.ke</a> or <a href="mailto:support@tenna.co.ke" className="text-primary underline font-medium">support@tenna.co.ke</a> with the subject <em>"Account Deletion Request"</em> from your registered email address.</li>
          </ul>
          <p className="text-xs text-text-secondary/80"><strong>Data Deleted:</strong> Your personal profile, contact information, password credentials, biometric identifiers, device push tokens, and notification history are deleted immediately upon request.</p>
          <p className="text-xs text-text-secondary/80"><strong>Data Retained:</strong> Anonymized payment audit logs and concluded lease agreements are retained for up to 7 years solely to satisfy statutory financial record-keeping mandates under Kenyan tax and property law.</p>
        </div>
      </PrivacySection>

      <PrivacySection title="8. Cookies and Tracking">
        <p>We use session cookies essential for authentication (login sessions). We do not use third-party advertising cookies or trackers. You can disable cookies in your browser settings, but doing so may affect your ability to log in.</p>
      </PrivacySection>

      <PrivacySection title="9. Security">
        <p>We implement industry-standard security measures including:</p>
        <ul className="list-disc list-inside space-y-2 pl-4">
          <li>HTTPS encryption for all data in transit.</li>
          <li>Bcrypt hashing for all stored passwords.</li>
          <li>Optional two-factor authentication (2FA) for accounts.</li>
          <li>Audit logs for all sensitive administrative actions.</li>
        </ul>
        <p>No system is 100% secure. In the event of a data breach, we will notify affected users and the ODPC within 72 hours as required by law.</p>
      </PrivacySection>

      <PrivacySection title="10. Changes to This Policy">
        <p>We may update this Privacy Policy from time to time. We will notify you of significant changes by posting a notice on our platform or by email.</p>
      </PrivacySection>

      <PrivacySection title="11. Contact Us">
        <p>For any privacy-related questions, concerns, or requests, please contact:</p>
        <div className="glass-panel rounded-2xl p-6 mt-4 space-y-2">
          <p><strong>Tenna Kenya — Data Privacy Team</strong></p>
          <p>Email: <a href="mailto:privacy@tenna.co.ke" className="text-primary hover:underline">privacy@tenna.co.ke</a></p>
          <p>Phone: +254 791 087 502</p>
          <p>Location: Nairobi, Kenya</p>
        </div>
      </PrivacySection>
    </div>
  );
}