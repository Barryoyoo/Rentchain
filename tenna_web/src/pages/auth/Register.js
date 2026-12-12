import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { publicAPI } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Buildings, Eye, EyeSlash, House, Key } from '@phosphor-icons/react';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { toast } from 'sonner';

const Register = () => {
  const navigate = useNavigate();
  const { register, error } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone_number: '',
    role: 'agent',
    property_id: '',
    room_number: '',
  });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [properties, setProperties] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const res = await publicAPI.getProperties();
        console.log('[DEBUG] Fetched public properties:', res.data);
        setProperties(res.data);
      } catch (err) {
        console.error('Failed to fetch properties');
      }
    };
    fetchProperties();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    if (!acceptedTerms) {
      setLocalError('You must confirm you are 18 or older and accept the Terms of Service & Privacy Policy.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setLocalError('Passwords do not match');
      return;
    }

    if (formData.password.length < 8) {
      setLocalError('Password must be at least 8 characters');
      return;
    }

    if (formData.role === 'tenant' && (!formData.property_id || !formData.room_number)) {
      setLocalError('Property and Room Number are required for tenants');
      return;
    }

    setLoading(true);

    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone_number: formData.phone_number || null,
        role: formData.role,
        property_id: formData.property_id,
        room_number: formData.room_number,
      });
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (err) {
      setLocalError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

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

      <Card className="w-full max-w-lg relative z-10 glass-card shadow-xl border-0 overflow-y-auto max-h-[90vh]">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-surface-alt rounded-full flex items-center justify-center mb-4 border border-border">
            <Buildings size={32} className="text-primary" weight="duotone" />
          </div>
          <CardTitle className="text-2xl font-heading text-text-primary">Create Account</CardTitle>
          <CardDescription className="text-text-secondary">
            Join Kenya's trusted real estate platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {(localError || error) && (
              <div className="p-3 bg-danger/10 border border-danger/20 rounded-lg text-danger text-sm">
                {localError || error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-text-primary">Full Name</Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="bg-surface-alt border-border"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-text-primary">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="your@email.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="bg-surface-alt border-border"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone_number" className="text-text-primary">Phone Number</Label>
                <Input
                  id="phone_number"
                  name="phone_number"
                  type="tel"
                  placeholder="+254 700 000 000"
                  value={formData.phone_number}
                  onChange={handleChange}
                  className="bg-surface-alt border-border"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role" className="text-text-primary">I am a...</Label>
                <Select value={formData.role === 'tenant' ? 'guest' : formData.role} onValueChange={(value) => setFormData(prev => ({ ...prev, role: value }))}>
                  <SelectTrigger className="bg-surface-alt border-border">
                    <SelectValue placeholder="Select account type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="guest">Renter / Guest (Looking for a home)</SelectItem>
                    <SelectItem value="agent">Property Owner / Manager</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="password" className="text-text-primary">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min. 8 chars"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="bg-surface-alt border-border pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary"
                  >
                    {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-text-primary">Confirm</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-type password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    className="bg-surface-alt border-border pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary"
                  >
                    {showConfirmPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Explicit 18+ & Legal Terms Consent (Checklist Item 6 & 17) */}
            <div className="flex items-start gap-2.5 pt-2">
              <input
                type="checkbox"
                id="termsConsent"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary accent-emerald-600 cursor-pointer"
                required
              />
              <label htmlFor="termsConsent" className="text-xs text-text-secondary leading-relaxed cursor-pointer select-none">
                I confirm I am <strong>18 years of age or older</strong> and agree to Tenna's{' '}
                <Link to="/terms-of-service" target="_blank" className="text-primary hover:underline font-bold">
                  Terms of Service
                </Link>
                {' '}and{' '}
                <Link to="/privacy-policy" target="_blank" className="text-primary hover:underline font-bold">
                  Privacy Policy
                </Link>
                .
              </label>
            </div>

            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary-hover text-white py-6 text-lg font-heading"
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-text-secondary">
              Already have an account?{' '}
              <Link to="/login" className="text-primary hover:text-primary-hover font-medium underline underline-offset-4">
                Sign in
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Register;
