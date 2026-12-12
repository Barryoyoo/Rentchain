import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Buildings, Eye, EyeSlash, ShieldCheck } from '@phosphor-icons/react';
import { Dot } from 'lucide-react';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '../../components/ui/input-otp';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useCompany } from '../../contexts/CompanyContext';

const Login = () => {
  const navigate = useNavigate();
  const { login, loginWith2FA, error } = useAuth();
  const { isSubdomain } = useCompany();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);
  const [requiresSelection, setRequiresSelection] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [selectedProfileId, setSelectedProfileId] = useState(null);
  const [otpCode, setOtpCode] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    setLoading(true);

    try {
      const result = await login(email, password);
      if (result.requires_selection) {
        setProfiles(result.profiles);
        setRequiresSelection(true);
      } else if (result.requires_2fa) {
        setRequires2FA(true);
        setSelectedProfileId(result.selected_profile);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handle2FASubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    setLoading(true);

    try {
      await loginWith2FA(email, password, otpCode, selectedProfileId);
      navigate('/dashboard');
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSelect = async (profile_id) => {
    setLocalError('');
    setLoading(true);

    try {
      const result = await login(email, password, profile_id);
      if (result.requires_2fa) {
        setRequiresSelection(false);
        setRequires2FA(true);
        setSelectedProfileId(result.selected_profile);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (requires2FA) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{
          backgroundImage: 'url(/bg-login.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        <div className="absolute inset-0 bg-black/50" />

        <div className="absolute top-6 right-6 z-50">
          <ThemeToggle />
        </div>

        <Card className="w-full max-w-md relative z-10 glass-card shadow-xl border-0">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <ShieldCheck size={32} className="text-primary" weight="duotone" />
            </div>
            <CardTitle className="text-2xl font-heading text-text-primary">Two-Factor Authentication</CardTitle>
            <CardDescription className="text-text-secondary">
              Enter the 6-digit code from your authenticator app
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handle2FASubmit} className="space-y-6">
              {localError && (
                <div className="p-3 bg-danger/10 border border-danger/20 rounded-lg text-danger text-sm">
                  {localError}
                </div>
              )}

              <div className="flex justify-center">
                <InputOTP
                  maxLength={6}
                  value={otpCode}
                  onChange={setOtpCode}
                  data-testid="2fa-otp-input"
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary-hover text-white"
                disabled={loading || otpCode.length !== 6}
                data-testid="2fa-verify-btn"
              >
                {loading ? 'Verifying...' : 'Verify & Login'}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setRequires2FA(false)}
              >
                Back to Login
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (requiresSelection) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{
          backgroundImage: 'url(/bg-login.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        <div className="absolute inset-0 bg-black/50" />

        <div className="absolute top-6 right-6 z-50">
          <ThemeToggle />
        </div>

        <Card className="w-full max-w-md relative z-10 glass-card shadow-xl border-0">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <Buildings size={32} className="text-primary" weight="duotone" />
            </div>
            <CardTitle className="text-2xl font-heading text-text-primary">Select Profile</CardTitle>
            <CardDescription className="text-text-secondary">
              Your email is associated with multiple profiles. Which one would you like to access?
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {localError && (
                <div className="p-3 bg-danger/10 border border-danger/20 rounded-lg text-danger text-sm">
                  {localError}
                </div>
              )}
              <div className="grid gap-3">
                {profiles.map(profile => (
                  <button
                    key={profile.profile_id}
                    disabled={loading}
                    onClick={() => handleProfileSelect(profile.profile_id)}
                    className="flex flex-col items-start p-4 border border-border rounded-lg bg-surface-alt hover:border-primary hover:bg-primary/5 transition-colors text-left"
                  >
                    <span className="font-medium text-text-primary">{profile.name}</span>
                    <span className="text-xs text-text-secondary capitalize flex items-center gap-0.5">{profile.role}<Dot size={12} />{profile.type}</span>
                  </button>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full mt-4"
                disabled={loading}
                onClick={() => setRequiresSelection(false)}
              >
                Back to Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        backgroundImage: 'url(/bg-login.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed'
      }}
    >
      <div className="absolute inset-0 bg-black/50" />

      <div className="absolute top-6 right-6 z-50">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-md relative z-10 glass-card shadow-xl border-0">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Buildings size={32} className="text-primary" weight="duotone" />
          </div>
          <CardTitle className="text-2xl font-heading text-text-primary">Welcome to Tenna</CardTitle>
          <CardDescription className="text-text-secondary">
            Kenya's trusted real estate management platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {(localError || error) && (
              <div className="p-3 bg-danger/10 border border-danger/20 rounded-lg text-danger text-sm">
                {localError || error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-text-primary">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-surface-alt border-border focus:border-primary focus:ring-1 focus:ring-primary"
                data-testid="login-email-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-text-primary">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="bg-surface-alt border-border focus:border-primary focus:ring-1 focus:ring-primary pr-10"
                  data-testid="login-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                >
                  {showPassword ? <EyeSlash size={20} /> : <Eye size={20} />}
                </button>
              </div>
              <div className="flex justify-end mt-1">
                <Link to="/forgot-password" className="text-xs text-primary hover:text-primary-hover font-medium">
                  Forgot password?
                </Link>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary-hover text-white"
              disabled={loading}
              data-testid="login-submit-btn"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-text-secondary">
              Don't have an account?{' '}
              <Link to="/register" className="text-primary hover:text-primary-hover font-medium">
                Create account
              </Link>
            </p>
          </div>

          <div className="mt-4 pt-4 border-t border-border flex flex-col gap-3">
            <Link to="/register" className="w-full">
               <Button variant="outline" className="w-full bg-surface-alt/50 border-primary/20 hover:border-primary text-primary font-medium">
                 Are you an Agency or Landlord? List your Property
               </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
