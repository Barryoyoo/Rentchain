import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Envelope, Phone, Buildings, RocketLaunch, ShieldCheck, Lock, Globe, CheckCircle } from '@phosphor-icons/react';

export function AgencyBranding({ onBack }) {
  const navigate = useNavigate();
  return (
    <div className="hidden lg:flex flex-col justify-center w-[40%] p-12">
      <button onClick={onBack} className="flex items-center gap-2 text-sm font-bold mb-10 text-primary hover:opacity-70 transition-opacity">
        Back to Home
      </button>
      <h1 className="text-5xl font-heading font-black mb-6 leading-[1.1] text-text-primary">
        Register Your Agency on <span className="text-primary">RentChain</span>
      </h1>
      <p className="text-lg mb-10 text-text-secondary leading-relaxed">
        Join Kenya's fastest-growing property management network. Automate your rent collection, manage tenants digitally, and scale your portfolio.
      </p>
      <div className="space-y-6">
        {[
          { icon: ShieldCheck, t: 'Verified Network',  d: 'Your data is secured with enterprise-grade encryption.' },
          { icon: Buildings,   t: 'Digital Portfolio', d: 'Manage buildings, units, and tenants from one single hub.' },
          { icon: Globe,       t: 'Private Portal',    d: 'Get your own dedicated subdomain for your agency branding.' },
        ].map((item, i) => (
          <div key={i} className="flex gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-primary/10 text-primary">
              <item.icon size={24} weight="duotone" />
            </div>
            <div>
              <h4 className="font-bold text-base text-text-primary">{item.t}</h4>
              <p className="text-sm text-text-secondary">{item.d}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AgencyRegisterForm({ form, set, subdomainPreview, submit, loading, error }) {
  return (
    <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-surface/30">
      <div className="w-full max-w-xl p-10 rounded-[32px] shadow-2xl glass-card">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-heading font-black mb-2 text-text-primary">Agency Registration</h2>
          <p className="text-text-secondary">Create your administrative master account.</p>
        </div>

        <form onSubmit={submit} className="space-y-5">
          {/* Company */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest mb-2 block text-text-secondary">Company / Agency Name</label>
            <div className="relative">
              <Buildings size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
              <input className="w-full h-14 pl-12 pr-4 rounded-2xl text-sm font-medium outline-none transition-all bg-background border-2 border-border focus:border-primary"
                placeholder="e.g. Real Star Properties"
                value={form.company_name} onChange={e => set('company_name', e.target.value)} required />
            </div>
            {subdomainPreview && (
              <div className="mt-2 flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/5 border border-primary/10">
                <Globe size={14} className="text-primary" />
                <p className="text-xs font-bold text-primary">Requested: {subdomainPreview}.rentchain.co.ke</p>
              </div>
            )}
          </div>

          {/* Name + Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              { key: 'name',  label: 'Admin Full Name', placeholder: 'Your Name',    Icon: User,     type: 'text' },
              { key: 'phone', label: 'Phone Number',    placeholder: '07XX XXX XXX', Icon: Phone,    type: 'tel'  },
            ].map(({ key, label, placeholder, Icon, type }) => (
              <div key={key}>
                <label className="text-xs font-black uppercase tracking-widest mb-2 block text-text-secondary">{label}</label>
                <div className="relative">
                  <Icon size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
                  <input type={type} className="w-full h-14 pl-12 pr-4 rounded-2xl text-sm font-medium outline-none transition-all bg-background border-2 border-border focus:border-primary"
                    placeholder={placeholder} value={form[key]} onChange={e => set(key, e.target.value)} required={key === 'name'} />
                </div>
              </div>
            ))}
          </div>

          {/* Email + Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              { key: 'email',    label: 'Work Email Address', placeholder: 'admin@agency.com', Icon: Envelope, type: 'email',    required: true },
              { key: 'password', label: 'Account Password',   placeholder: '••••••••',         Icon: Lock,     type: 'password', required: true },
            ].map(({ key, label, placeholder, Icon, type, required }) => (
              <div key={key}>
                <label className="text-xs font-black uppercase tracking-widest mb-2 block text-text-secondary">{label}</label>
                <div className="relative">
                  <Icon size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
                  <input type={type} className="w-full h-14 pl-12 pr-4 rounded-2xl text-sm font-medium outline-none transition-all bg-background border-2 border-border focus:border-primary"
                    placeholder={placeholder} value={form[key]} onChange={e => set(key, e.target.value)} required={required} />
                </div>
              </div>
            ))}
          </div>

          {error && <div className="p-4 rounded-xl text-sm font-bold bg-rose-500/10 border border-rose-500/20 text-rose-500">{error}</div>}

          <button type="submit" disabled={loading}
            className="w-full h-16 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-3 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 bg-primary shadow-xl shadow-primary/30">
            {loading
              ? <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : <>Create Agency Account <RocketLaunch size={20} weight="bold" /></>
            }
          </button>

          <p className="text-center text-[11px] text-text-secondary px-8">
            By registering, you agree to our Terms of Service. All registrations are subject to a verification check for security purposes.
          </p>
        </form>
      </div>
    </div>
  );
}

export function RegistrationSuccess({ form, subdomainPreview, onContinue }) {
  return (
    <div className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg text-center">
        <div className="mx-auto w-24 h-24 rounded-full flex items-center justify-center mb-8 bg-primary/10 border-2 border-primary/30">
          <CheckCircle size={48} weight="fill" className="text-primary" />
        </div>
        <h1 className="text-3xl font-heading font-black mb-4 text-text-primary">Registration Received</h1>
        <p className="text-lg mb-3 text-text-secondary">
          Welcome to the RentChain network, <span className="text-primary font-bold">{form.company_name}</span>.
        </p>
        <p className="text-base mb-8 text-text-secondary leading-relaxed">
          Your account has been created and submitted to our admin team for activation. You will be notified once your agency portal at{' '}
          <strong className="text-text-primary">{subdomainPreview}.rentchain.co.ke</strong> is live.
        </p>
        <div className="rounded-2xl p-6 mb-8 text-left glass-panel">
          <p className="font-bold mb-4 text-sm uppercase tracking-wider text-text-secondary">Next Steps</p>
          {[
            { step: '01', text: 'Administrative verification of your business' },
            { step: '02', text: 'Subdomain provision and SSL setup' },
            { step: '03', text: 'Account activation notification via Email' },
            { step: '04', text: 'Log in to your private agency dashboard' },
          ].map((s, i) => (
            <div key={i} className="flex items-start gap-4 mb-4 last:mb-0">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-black text-xs flex-shrink-0 bg-primary">{s.step}</div>
              <p className="text-sm pt-1 text-text-secondary">{s.text}</p>
            </div>
          ))}
        </div>
        <button onClick={onContinue}
          className="h-14 w-full rounded-2xl font-black text-sm text-white transition-all hover:opacity-90 shadow-lg bg-primary shadow-primary/20">
          Continue to Dashboard
        </button>
      </div>
    </div>
  );
}