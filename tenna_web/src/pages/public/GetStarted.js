import React, { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { AgencyBranding, AgencyRegisterForm, RegistrationSuccess } from './get-started/components/AgencyRegisterComponents';

export default function GetStarted() {
  const navigate = useNavigate();
  const { registerLandlord } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ company_name: '', name: '', email: '', phone: '', password: '', terms: true });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const subdomainPreview = useMemo(() =>
    form.company_name.toLowerCase().trim().replace(/[^a-z0-9]/g, '').slice(0, 20),
    [form.company_name]
  );

  const submit = async (e) => {
    e.preventDefault();
    if (!form.company_name || !form.name || !form.email || !form.password) {
      setError('Please fill in all required fields.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await registerLandlord({
        company_name: form.company_name,
        name: form.name,
        email: form.email,
        phone_number: form.phone,
        password: form.password,
      });
      if (res.success) { toast.success('Registration successful!'); setStep(2); }
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-background">
      <nav className="w-full px-6 h-20 flex items-center justify-between glass-header">
        <BrandLogo />
        <div className="flex items-center gap-4">
          <ThemeToggle />
          {step === 1 && <Link to="/login" className="text-sm font-bold text-text-secondary hover:text-primary transition-colors">Admin Login</Link>}
        </div>
      </nav>

      {step === 2 ? (
        <RegistrationSuccess form={form} subdomainPreview={subdomainPreview} onContinue={() => navigate('/pending')} />
      ) : (
        <div className="flex-1 flex max-w-7xl mx-auto w-full">
          <AgencyBranding onBack={() => navigate('/')} />
          <AgencyRegisterForm
            form={form} set={set}
            subdomainPreview={subdomainPreview}
            submit={submit} loading={loading} error={error}
          />
        </div>
      )}
    </div>
  );
}