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
  const [properties, setProperties] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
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
        backgroundImage: 'url(https://images.unsplash.com/photo-1669127300649-940337f1487e?w=1920)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="absolute inset-0 bg-black/40" />
      
      <div className="absolute top-6 right-6 z-50">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-lg relative z-10 bg-card/90 backdrop-blur-sm shadow-xl border-0 overflow-y-auto max-h-[90vh]">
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
                <Label htmlFor="role" className="text-text-primary">Account Type</Label>
                <Select value={formData.role} onValueChange={(value) => setFormData(prev => ({ ...prev, role: value }))}>
                  <SelectTrigger className="bg-surface-alt border-border">
                    <SelectValue placeholder="Select account type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="guest">Guest (Browse Only)</SelectItem>
                    <SelectItem value="tenant">Tenant (Pre-registered)</SelectItem>
                    <SelectItem value="agent">Agent (Owner/Manager)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {formData.role === 'tenant' && (
              <div className="p-4 bg-surface-alt rounded-xl border border-border space-y-4">
                <p className="text-xs text-text-primary font-bold flex items-center gap-2">
                  <Key size={14} className="text-primary" />
                  TENANT VERIFICATION REQUIRED
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="property_id" className="text-text-primary text-xs">Assigned Property</Label>
                    <Select value={formData.property_id} onValueChange={(v) => {
                      const prop = properties.find(p => p.property_id === v);
                      console.log('[DEBUG] Selected property:', prop);
                      console.log('[DEBUG] Rooms available:', prop?.rooms);
                      setFormData(f => ({ ...f, property_id: v, room_number: '' }));
                    }}>
                      <SelectTrigger className="bg-surface-alt border-border text-sm">
                        <SelectValue placeholder="Select property" />
                      </SelectTrigger>
                      <SelectContent>
                        {properties.map(p => (
                          <SelectItem key={p.property_id} value={p.property_id}>{p.title}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="room_number" className="text-text-primary text-xs">Unit / Room Number</Label>
                    <Select 
                      value={formData.room_number} 
                      onValueChange={(v) => setFormData(f => ({ ...f, room_number: v }))}
                      disabled={!formData.property_id}
                    >
                      <SelectTrigger className="bg-surface-alt border-border text-sm">
                        <SelectValue placeholder={formData.property_id ? "Select your unit" : "Select property first"} />
                      </SelectTrigger>
                      <SelectContent>
                        {properties.find(p => p.property_id === formData.property_id)?.rooms
                          ?.filter(r => !r.is_registered)
                          .map((room, idx) => (
                            <SelectItem key={idx} value={room.room_number}>{room.room_number}</SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                  <p className="text-[10px] text-primary font-bold uppercase tracking-widest mb-1">Important Note</p>
                  <p className="text-[10px] text-text-secondary leading-relaxed">
                    The <strong>Full Name</strong> entered above must match exactly what your Agent recorded. If registration fails, verify your official name with your Landlord.
                  </p>
                </div>
              </div>
            )}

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
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  placeholder="Re-type password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  className="bg-surface-alt border-border"
                />
              </div>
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
