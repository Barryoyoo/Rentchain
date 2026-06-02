import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { EnvelopeSimple, ArrowLeft } from '@phosphor-icons/react';
import { authAPI } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { toast } from 'sonner';
import { BrandLogo } from '../../components/ui/BrandLogo';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;
    
    setLoading(true);
    try {
      await authAPI.forgotPassword(email);
      setSubmitted(true);
      toast.success('Reset link sent! Please check your email.');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to request reset. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 relative">
      <Link to="/" className="absolute top-8 left-8 z-10 hidden lg:block">
        <BrandLogo />
      </Link>
      <div className="hidden lg:flex flex-col justify-center px-12 xl:px-24 bg-surface-alt relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/5 pattern-grid-lg" />
        <div className="relative z-10 max-w-lg">
          <h1 className="text-4xl xl:text-5xl font-heading font-black tracking-tight text-text-primary mb-6">
            Regain access to your property portfolio.
          </h1>
          <p className="text-lg text-text-secondary leading-relaxed">
            Enter your email address and we'll send you a secure link to reset your password and get back to managing your real estate.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 lg:p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/5 blur-[100px] rounded-full scale-150 animate-pulse pointer-events-none" />
        
        <div className="w-full max-w-md space-y-8 relative z-10 glass-card p-8 sm:p-10 rounded-2xl">
          <div className="lg:hidden mb-8 flex justify-center">
            <BrandLogo />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-text-primary text-center">Reset Password</h2>
            <p className="text-text-secondary text-sm text-center mt-2">
              We'll send a password recovery link to your email.
            </p>
          </div>

          {submitted ? (
            <div className="text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="w-16 h-16 bg-success/10 text-success rounded-full flex items-center justify-center mx-auto">
                <EnvelopeSimple size={32} weight="fill" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-text-primary">Check your inbox</h3>
                <p className="text-text-secondary mt-2">
                  We've sent an email to <span className="font-medium text-text-primary">{email}</span> with a link to reset your password.
                </p>
              </div>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => setSubmitted(false)}
              >
                Try another email
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <div className="relative">
                  <EnvelopeSimple className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" size={20} />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="pl-10 bg-surface-alt"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary-hover text-white h-11"
                disabled={loading}
              >
                {loading ? 'Sending link...' : 'Send reset link'}
              </Button>
            </form>
          )}

          <div className="text-center pt-2">
            <Link to="/login" className="text-sm text-primary hover:text-primary-hover font-medium inline-flex items-center">
              <ArrowLeft size={16} className="mr-1" /> Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
