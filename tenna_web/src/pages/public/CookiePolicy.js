import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { ArrowLeft, Cookie, ShieldCheck, CheckCircle } from '@phosphor-icons/react';

function CookieSection({ title, children }) {
  return (
    <div className="mb-10">
      <h2 className="text-xl font-heading font-black text-text-primary mb-4 border-b border-border pb-2">
        {title}
      </h2>
      <div className="text-text-secondary text-sm leading-relaxed space-y-3">{children}</div>
    </div>
  );
}

export default function CookiePolicy() {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <div className="min-h-screen bg-background font-sans">
      <nav className="sticky top-0 z-50 glass-header px-4 py-4 flex items-center gap-4 border-b border-border">
        <Link to="/" className="flex items-center gap-2 text-text-secondary hover:text-primary transition-colors text-sm font-bold">
          <ArrowLeft size={18} /> Back to Home
        </Link>
        <span className="flex-1 text-center font-heading font-black text-text-primary text-lg">Tenna Kenya</span>
        <Cookie size={22} className="text-primary" weight="duotone" />
      </nav>

      {/* Hero */}
      <div className="bg-surface border-b border-border py-16 text-center px-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-wider mb-4">
          <ShieldCheck size={16} weight="bold" /> Transparent Browser Storage
        </div>
        <h1 className="text-4xl md:text-5xl font-heading font-black text-text-primary mb-4">Cookie Policy</h1>
        <p className="text-text-secondary max-w-2xl mx-auto text-base">
          How Tenna Kenya uses essential cookies and local browser storage to keep your tenancy sessions secure.
        </p>
        <p className="text-xs text-text-secondary/60 mt-4 font-bold uppercase tracking-widest">Effective Date: October 2026</p>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-16">
        <CookieSection title="1. What Are Cookies?">
          <p>
            Cookies are small text files stored in your web browser by websites you visit. They are widely used to make websites work efficiently, authenticate secure user logins, and remember user interface preferences.
          </p>
        </CookieSection>

        <CookieSection title="2. The Cookies Tenna Uses">
          <p>
            Tenna strictly minimizes cookie usage. We only use cookies and browser storage necessary for platform functionality and security:
          </p>
          <div className="overflow-x-auto my-6">
            <table className="w-full text-left text-xs border border-border rounded-xl overflow-hidden">
              <thead className="bg-surface font-bold text-text-primary uppercase tracking-wider border-b border-border">
                <tr>
                  <th className="p-3.5">Cookie / Key</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Purpose</th>
                  <th className="p-3.5">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-text-secondary">
                <tr>
                  <td className="p-3.5 font-mono text-primary font-bold">rentchain_token</td>
                  <td className="p-3.5">Essential / Security</td>
                  <td className="p-3.5">Cryptographically signed JWT token maintaining your authenticated session.</td>
                  <td className="p-3.5">Session / 7 Days</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-mono text-primary font-bold">tenna_theme</td>
                  <td className="p-3.5">Functional / Preference</td>
                  <td className="p-3.5">Remembers your dark or light mode display preference.</td>
                  <td className="p-3.5">1 Year</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-mono text-primary font-bold">tenna_cookie_consent</td>
                  <td className="p-3.5">Consent Record</td>
                  <td className="p-3.5">Records whether you accepted or customized cookie settings.</td>
                  <td className="p-3.5">6 Months</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-mono text-primary font-bold">rentchain_subdomain</td>
                  <td className="p-3.5">Routing</td>
                  <td className="p-3.5">Routes custom agency subdomains for property management portals.</td>
                  <td className="p-3.5">Session</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CookieSection>

        <CookieSection title="3. What Tenna Does NOT Use">
          <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-2">
            <p className="font-bold text-text-primary text-sm flex items-center gap-2">
              <CheckCircle size={18} className="text-emerald-500" weight="fill" />
              Zero Third-Party Advertising Trackers
            </p>
            <p className="text-xs text-text-secondary">
              We do not use advertising tracking cookies (e.g., Meta Pixel, Google AdSense, Criteo) or cross-site tracking scripts. We never sell your browsing history, searches, or property views to data brokers.
            </p>
          </div>
        </CookieSection>

        <CookieSection title="4. How to Control Cookies in Your Browser">
          <p>
            Most modern web browsers allow you to control cookies through their settings preferences. You can configure your browser to reject cookies or delete existing cookies:
          </p>
          <ul className="list-disc list-inside space-y-1.5 pl-4 text-xs">
            <li><strong>Google Chrome:</strong> Settings &rarr; Privacy and security &rarr; Cookies and other site data.</li>
            <li><strong>Apple Safari:</strong> Preferences &rarr; Privacy &rarr; Manage Website Data.</li>
            <li><strong>Mozilla Firefox:</strong> Settings &rarr; Privacy & Security &rarr; Cookies and Site Data.</li>
            <li><strong>Microsoft Edge:</strong> Settings &rarr; Cookies and site permissions.</li>
          </ul>
          <p className="text-xs text-amber-500 font-medium mt-2">
            *Please note that disabling strictly necessary authentication cookies will prevent you from logging into your tenant or landlord dashboard.
          </p>
        </CookieSection>

        <CookieSection title="5. Questions & Contact">
          <p>
            For inquiries regarding our cookie practices, reach our Data Protection Officer at:
          </p>
          <p className="font-semibold text-text-primary mt-1">
            Email: <a href="mailto:privacy@tenna.co.ke" className="text-primary hover:underline">privacy@tenna.co.ke</a>
          </p>
        </CookieSection>
      </div>

      <PublicFooter />
    </div>
  );
}
