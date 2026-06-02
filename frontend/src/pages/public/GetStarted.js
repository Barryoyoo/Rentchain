import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAuth } from '../../contexts/AuthContext';
import { 
  ArrowLeft, 
  User, 
  Envelope, 
  Phone, 
  Buildings, 
  RocketLaunch, 
  ShieldCheck,
  Lock,
  Globe,
  CheckCircle
} from '@phosphor-icons/react';
import { toast } from 'sonner';

export default function GetStarted() {
  const navigate = useNavigate();
  const { registerLandlord } = useAuth();
  const [step, setStep] = useState(1); // 1=form, 2=success
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [form, setForm] = useState({ 
    company_name: '',
    name: '', 
    email: '', 
    phone: '', 
    password: '',
    terms: true
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // Dynamic subdomain preview logic
  const subdomainPreview = useMemo(() => {
    if (!form.company_name) return '';
    return form.company_name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 20);
  }, [form.company_name]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.company_name || !form.name || !form.email || !form.password) { 
      setError('Please fill in all required fields.'); 
      return; 
    }
    
    setError('');
    setLoading(true);
    
    try {
      const data = {
        company_name: form.company_name,
        name: form.name,
        email: form.email,
        phone_number: form.phone,
        password: form.password
      };
      
      const res = await registerLandlord(data);
      if (res.success) {
        toast.success('Registration successful!');
        setStep(2);
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (step === 2) {
    return (
      <div className="min-h-screen flex flex-col font-sans bg-background">
        <nav className="w-full px-6 h-20 flex items-center justify-between border-b border-border">
          <BrandLogo />
          <ThemeToggle />
        </nav>
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-lg text-center">
            <div className="mx-auto w-24 h-24 rounded-full flex items-center justify-center mb-8 bg-emerald-500/10 border-2 border-emerald-500/30">
              <RocketLaunch size={48} weight="fill" className="text-emerald-500" />
            </div>
            <h1 className="text-3xl font-heading font-black mb-4 text-text-primary">
              Registration Received! 🚀
            </h1>
            <p className="text-lg mb-3 text-text-secondary">
              Welcome to the RentChain network, <span className="text-emerald-500 font-bold">{form.company_name}</span>.
            </p>
            <p className="text-base mb-8 text-text-secondary leading-relaxed">
              Your account is successfully created and has been sent to our SuperAdmin team for activation. You will receive an email confirmation once your agency portal at <strong className="text-text-primary">{subdomainPreview}.rentchain.co.ke</strong> is live.
            </p>

            <div className="rounded-2xl p-6 mb-8 text-left bg-surface border border-border mt-10">
              <p className="font-bold mb-4 text-sm uppercase tracking-wider text-text-secondary">Next Steps</p>
              {[
                { step: '01', text: 'Administrative verification of your business' },
                { step: '02', text: 'Subdomain provision and SSL setup' },
                { step: '03', text: 'Account activation notification via Email' },
                { step: '04', text: 'Log in to your private agency dashboard' },
              ].map((s, i) => (
                <div key={i} className="flex items-start gap-4 mb-4 last:mb-0">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-black text-xs flex-shrink-0 bg-emerald-500">
                    {s.step}
                  </div>
                  <p className="text-sm pt-1 text-text-secondary">{s.text}</p>
                </div>
              ))}
            </div>

            <button onClick={() => navigate('/pending')}
              className="h-14 w-full rounded-2xl font-black text-sm text-white transition-all hover:opacity-90 shadow-lg bg-emerald-500 shadow-emerald-500/20">
              Go to Waiting Room
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col font-sans bg-background">
      <nav className="w-full px-6 h-20 flex items-center justify-between border-b border-border">
        <BrandLogo />
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <Link to="/login" className="text-sm font-bold text-text-secondary hover:text-emerald-500 transition-colors">Admin Login</Link>
        </div>
      </nav>

      <div className="flex-1 flex max-w-7xl mx-auto w-full">
        {/* Left: Branding */}
        <div className="hidden lg:flex flex-col justify-center w-[40%] p-12">
          <button onClick={() => navigate('/')} className="flex items-center gap-2 text-sm font-bold mb-10 text-emerald-500 hover:opacity-70 transition-opacity">
            <ArrowLeft size={16} /> Back to Home
          </button>

          <h1 className="text-5xl font-heading font-black mb-6 leading-[1.1] text-text-primary">
            Register Your Agency on <span className="text-emerald-500">RentChain</span>
          </h1>
          <p className="text-lg mb-10 text-text-secondary leading-relaxed">
            Join Kenya's fastest-growing property management network. Automate your rent collection, manage tenants digitally, and scale your portfolio.
          </p>

          <div className="space-y-6">
            {[
              { icon: ShieldCheck, t: 'Verified Network', d: 'Your data is secured with enterprise-grade encryption.' },
              { icon: Buildings, t: 'Digital Portfolio', d: 'Manage buildings, units, and tenants from one single hub.' },
              { icon: Globe, t: 'Private Portal', d: 'Get your own dedicated subdomain for your agency branding.' },
            ].map((item, i) => (
              <div key={i} className="flex gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-emerald-500/10 text-emerald-500">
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

        {/* Right: Registration Form */}
        <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-surface/30">
          <div className="w-full max-w-xl p-10 rounded-[32px] shadow-2xl bg-surface border border-border">
            <div className="mb-10 text-center">
              <h2 className="text-3xl font-heading font-black mb-2 text-text-primary">Agency Registration</h2>
              <p className="text-text-secondary">Create your administrative master account.</p>
            </div>

            <form onSubmit={submit} className="space-y-5">
              <div className="space-y-5">
                {/* Company & Subdomain Preview */}
                <div>
                  <label className="text-xs font-black uppercase tracking-widest mb-2 block text-text-secondary">Company / Agency Name</label>
                  <div className="relative">
                    <Buildings size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
                    <input className="w-full h-14 pl-12 pr-4 rounded-2xl text-sm font-medium outline-none transition-all bg-background border-2 border-border focus:border-emerald-500"
                      placeholder="e.g. Real Star Properties"
                      value={form.company_name} onChange={e => set('company_name', e.target.value)} required />
                  </div>
                  {subdomainPreview && (
                    <div className="mt-2 flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                      <Globe size={14} className="text-emerald-500" />
                      <p className="text-xs font-bold text-emerald-500">
                        Requested: {subdomainPreview}.rentchain.co.ke
                      </p>
                    </div>
                  )}
                </div>

                {/* Personal Info Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="text-xs font-black uppercase tracking-widest mb-2 block text-text-secondary">Admin Full Name</label>
                    <div className="relative">
                      <User size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
                      <input className="w-full h-14 pl-12 pr-4 rounded-2xl text-sm font-medium outline-none transition-all bg-background border-2 border-border focus:border-emerald-500"
                        placeholder="Your Name"
                        value={form.name} onChange={e => set('name', e.target.value)} required />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase tracking-widest mb-2 block text-text-secondary">Phone Number</label>
                    <div className="relative">
                      <Phone size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
                      <input className="w-full h-14 pl-12 pr-4 rounded-2xl text-sm font-medium outline-none transition-all bg-background border-2 border-border focus:border-emerald-500"
                        placeholder="07XX XXX XXX"
                        value={form.phone} onChange={e => set('phone', e.target.value)} />
                    </div>
                  </div>
                </div>

                {/* Account Credentials */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="text-xs font-black uppercase tracking-widest mb-2 block text-text-secondary">Work Email Address</label>
                    <div className="relative">
                      <Envelope size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
                      <input type="email" className="w-full h-14 pl-12 pr-4 rounded-2xl text-sm font-medium outline-none transition-all bg-background border-2 border-border focus:border-emerald-500"
                        placeholder="admin@agency.com"
                        value={form.email} onChange={e => set('email', e.target.value)} required />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase tracking-widest mb-2 block text-text-secondary">Account Password</label>
                    <div className="relative">
                      <Lock size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
                      <input type="password" 
                        className="w-full h-14 pl-12 pr-4 rounded-2xl text-sm font-medium outline-none transition-all bg-background border-2 border-border focus:border-emerald-500"
                        placeholder="••••••••"
                        value={form.password} onChange={e => set('password', e.target.value)} required />
                    </div>
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-4 rounded-xl text-sm font-bold bg-rose-500/10 border border-rose-500/20 text-rose-500">
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading}
                className="w-full h-16 rounded-2xl font-black text-sm text-gray-900 flex items-center justify-center gap-3 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 bg-emerald-500 shadow-xl shadow-emerald-500/30">
                {loading ? (
                  <div className="w-6 h-6 border-3 border-gray-900/30 border-t-gray-900 rounded-full animate-spin" />
                ) : (
                  <>Create Agency Account <RocketLaunch size={20} weight="bold" /></>
                )}
              </button>

              <p className="text-center text-[11px] text-text-secondary px-8">
                By registering, you agree to our Terms of Service. All registrations are subject to verification check for security purposes.
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
