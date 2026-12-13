import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { authAPI, settingsAPI } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '../../../components/ui/input-otp';
import {
  ShieldCheck,
  Key,
  User,
  UserCircle,
  Lock,
  QrCode,
  Buildings,
  CurrencyDollar,
  Gear,
  Globe,
  Devices,
  BellRinging,
  Calculator,
  Eye,
  EyeSlash
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { ActiveSessionsManager } from '../../../components/ui/ActiveSessionsManager';
import { AutomatedReminderManager } from '../../../components/ui/AutomatedReminderManager';
import { RoiYieldCalculator } from '../../../components/ui/RoiYieldCalculator';
import { HostVerificationCalculator } from '../../../components/ui/HostVerificationCalculator';

const Settings = () => {
  const { user, checkAuth, isAdmin, isSuper } = useAuth();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('account');
  
  // Account State
  const [twoFADialog, setTwoFADialog] = useState({ open: false, qrCode: null, secret: null });
  const [otpCode, setOtpCode] = useState('');
  const [disableDialog, setDisableDialog] = useState(false);
  const [disableCode, setDisableCode] = useState('');
  const [passwordState, setPasswordState] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Agency/System State
  const [agencySettings, setAgencySettings] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    mpesa_till: '',
    mpesa_paybill: ''
  });
  const [systemSettings, setSystemSettings] = useState({
    site_name: '',
    support_email: '',
    support_phone: '',
    platform_fee: 0
  });

  useEffect(() => {
    if (isAdmin && (activeTab === 'agency' || activeTab === 'billing')) fetchAgencySettings();
    if (isSuper && activeTab === 'system') fetchSystemSettings();
  }, [activeTab, isAdmin, isSuper]);

  const fetchAgencySettings = async () => {
    try {
      setLoading(true);
      const res = await settingsAPI.getAgency(user?.company_id);
      setAgencySettings({
        name: res.data.name || '',
        email: res.data.contact_email || '',
        phone: res.data.contact_phone || '',
        address: res.data.address || '',
        mpesa_till: res.data.mpesa_till || '',
        mpesa_paybill: res.data.mpesa_paybill || ''
      });
    } catch (err) {
      toast.error('Failed to load agency settings');
    } finally { setLoading(false); }
  };

  const fetchSystemSettings = async () => {
    try {
      setLoading(true);
      const res = await settingsAPI.getSystem();
      setSystemSettings(res.data);
    } catch (err) {
      toast.error('Failed to load system settings');
    } finally { setLoading(false); }
  };

  const handleUpdateAgency = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await settingsAPI.updateAgency({
        ...agencySettings,
        contact_email: agencySettings.email,
        contact_phone: agencySettings.phone
      });
      toast.success('Agency settings updated');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Update failed');
    } finally { setLoading(false); }
  };

  const handleUpdateSystem = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await settingsAPI.updateSystem(systemSettings);
      toast.success('System parameters updated');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Update failed');
    } finally { setLoading(false); }
  };

  const handleSetup2FA = async () => {
    try {
      setLoading(true);
      const response = await authAPI.setup2FA();
      setTwoFADialog({ open: true, qrCode: response.data.qr_code, secret: response.data.secret });
    } catch (err) { toast.error('Failed to setup 2FA'); } finally { setLoading(false); }
  };

  const handleVerify2FA = async () => {
    try {
      setLoading(true);
      await authAPI.verify2FA(otpCode);
      toast.success('2FA enabled successfully');
      setTwoFADialog({ open: false, qrCode: null, secret: null });
      setOtpCode('');
      checkAuth();
    } catch (err) { toast.error('Invalid verification code'); } finally { setLoading(false); }
  };

  const handleDisable2FA = async () => {
    try {
      setLoading(true);
      await authAPI.disable2FA(disableCode);
      toast.success('2FA disabled successfully');
      setDisableDialog(false);
      setDisableCode('');
      checkAuth();
    } catch (err) { toast.error('Invalid verification code'); } finally { setLoading(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordState.newPassword !== passwordState.confirmPassword) return toast.error('Passwords do not match');
    try {
      setLoading(true);
      await authAPI.changePassword({ currentPassword: passwordState.currentPassword, newPassword: passwordState.newPassword });
      toast.success('Password updated');
      setPasswordState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) { toast.error(err.response?.data?.detail || 'Password update failed'); } finally { setLoading(false); }
  };

  return (
    <div className="space-y-6 fade-in max-w-5xl">
      <div>
        <h1 className="text-2xl font-heading font-bold text-text-primary">Configuration Hub</h1>
        <p className="text-text-secondary mt-1">Refine your identity and platform preferences</p>
      </div>

      <Tabs defaultValue="account" value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-surface-alt p-1.5 h-auto min-h-11 w-full border border-border flex flex-wrap justify-start gap-1">
          <TabsTrigger value="account" className="gap-2 px-3 sm:px-4 py-2 text-xs font-bold whitespace-nowrap">
            <User size={16} /> Account
          </TabsTrigger>
          <TabsTrigger value="sessions" className="gap-2 px-3 sm:px-4 py-2 text-xs font-bold whitespace-nowrap">
            <Devices size={16} /> Sessions & Security
          </TabsTrigger>
          <TabsTrigger value="reminders" className="gap-2 px-3 sm:px-4 py-2 text-xs font-bold whitespace-nowrap">
            <BellRinging size={16} /> Reminders
          </TabsTrigger>
          <TabsTrigger value="calculators" className="gap-2 px-3 sm:px-4 py-2 text-xs font-bold whitespace-nowrap">
            <Calculator size={16} /> Yield & Verification
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="agency" className="gap-2 px-3 sm:px-4 py-2 text-xs font-bold whitespace-nowrap">
              <Buildings size={16} /> Agency
            </TabsTrigger>
          )}
          {isAdmin && (
            <TabsTrigger value="billing" className="gap-2 px-3 sm:px-4 py-2 text-xs font-bold whitespace-nowrap">
              <CurrencyDollar size={16} /> Billing
            </TabsTrigger>
          )}
          {isSuper && (
            <TabsTrigger value="system" className="gap-2 px-3 sm:px-4 py-2 text-xs font-bold whitespace-nowrap">
              <Globe size={16} /> System
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="account" className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <UserCircle size={20} className="text-primary" />
                  Personal Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input value={user?.name || ''} disabled className="bg-surface-alt" />
                </div>
                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input value={user?.email || ''} disabled className="bg-surface-alt" />
                </div>
                <div className="space-y-2">
                  <Label>Linked Agency</Label>
                  <Input value={user?.company_id || 'System Native'} disabled className="bg-surface-alt" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Lock size={20} className="text-primary" />
                  Security Keys
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Current Password</Label>
                    <div className="relative">
                      <Input 
                        type={showCurrentPassword ? "text" : "password"} 
                        required 
                        value={passwordState.currentPassword} 
                        onChange={(e) => setPasswordState(p => ({ ...p, currentPassword: e.target.value }))} 
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                      >
                        {showCurrentPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>New Password</Label>
                    <div className="relative">
                      <Input 
                        type={showNewPassword ? "text" : "password"} 
                        required 
                        value={passwordState.newPassword} 
                        onChange={(e) => setPasswordState(p => ({ ...p, newPassword: e.target.value }))} 
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                      >
                        {showNewPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Confirm Password</Label>
                    <div className="relative">
                      <Input 
                        type={showConfirmPassword ? "text" : "password"} 
                        required 
                        value={passwordState.confirmPassword} 
                        onChange={(e) => setPasswordState(p => ({ ...p, confirmPassword: e.target.value }))} 
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                      >
                        {showConfirmPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" disabled={loading} className="w-full bg-primary text-white">Update Credentials</Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ShieldCheck size={20} className="text-primary" />
                Multi-Factor Shield
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between p-6 bg-surface-alt rounded-lg border border-border">
              <div>
                <p className="font-bold text-text-primary">Two-Factor Authentication</p>
                <p className="text-sm text-text-secondary mt-1">Additional biometric or code-based vault protection</p>
              </div>
              {user?.has_2fa ? (
                <Button variant="outline" onClick={() => setDisableDialog(true)} className="text-danger border-danger hover:bg-danger hover:text-white">Disable Shield</Button>
              ) : (
                <Button onClick={handleSetup2FA} disabled={loading} className="bg-primary text-white">Initialize Setup</Button>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sessions" className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
          <ActiveSessionsManager />
        </TabsContent>

        <TabsContent value="reminders" className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
          <AutomatedReminderManager />
        </TabsContent>

        <TabsContent value="calculators" className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
          <RoiYieldCalculator />
          <HostVerificationCalculator />
        </TabsContent>

        <TabsContent value="agency" className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
           <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Buildings size={20} className="text-primary" />
                Agency Foundation
              </CardTitle>
              <CardDescription>Official business details and white-label parameters</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateAgency} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Agency Name</Label>
                    <Input value={agencySettings.name} onChange={e => setAgencySettings(a => ({...a, name: e.target.value}))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Official Email</Label>
                    <Input type="email" value={agencySettings.email} onChange={e => setAgencySettings(a => ({...a, email: e.target.value}))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Support Phone</Label>
                    <Input value={agencySettings.phone} onChange={e => setAgencySettings(a => ({...a, phone: e.target.value}))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Physical Address</Label>
                    <Input value={agencySettings.address} onChange={e => setAgencySettings(a => ({...a, address: e.target.value}))} />
                  </div>
                </div>
                <Button type="submit" disabled={loading} className="bg-primary text-white">Save Business Profile</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CurrencyDollar size={20} className="text-primary" />
                M-Pesa Collections
              </CardTitle>
              <CardDescription>Configure where your tenants receive and pay their rent invoices</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateAgency} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>M-Pesa Till Number (Buy Goods)</Label>
                    <Input value={agencySettings.mpesa_till} onChange={e => setAgencySettings(a => ({...a, mpesa_till: e.target.value}))} placeholder="e.g. 524100" />
                  </div>
                  <div className="space-y-2">
                    <Label>M-Pesa Paybill (Business Number)</Label>
                    <Input value={agencySettings.mpesa_paybill} onChange={e => setAgencySettings(a => ({...a, mpesa_paybill: e.target.value}))} placeholder="e.g. 247247" />
                  </div>
                </div>
                <p className="text-xs text-text-secondary italic mt-4">Note: These numbers will be automatically included in Tenant SMS billing reminders.</p>
                <Button type="submit" disabled={loading} className="bg-primary text-white mt-4">Save Billing config</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Globe size={20} className="text-primary" />
                Global Platform Controller
              </CardTitle>
              <CardDescription>System-wide defaults for the entire Tenna ecosystem</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateSystem} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Platform Name</Label>
                    <Input value={systemSettings.site_name} onChange={e => setSystemSettings(s => ({...s, site_name: e.target.value}))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Admin Support Email</Label>
                    <Input value={systemSettings.support_email} onChange={e => setSystemSettings(s => ({...s, support_email: e.target.value}))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Global Support Phone</Label>
                    <Input value={systemSettings.support_phone} onChange={e => setSystemSettings(s => ({...s, support_phone: e.target.value}))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Revenue Fee (%)</Label>
                    <Input type="number" value={systemSettings.platform_fee} onChange={e => setSystemSettings(s => ({...s, platform_fee: e.target.value}))} />
                  </div>
                </div>
                <Button type="submit" disabled={loading} className="bg-primary text-white mt-4">Apply Global Changes</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialogs for 2FA preserved but optimized */}
      <Dialog open={twoFADialog.open} onOpenChange={(open) => { if (!open) setTwoFADialog({ open: false, qrCode: null, secret: null }); setOtpCode(''); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><QrCode size={20} /> Authentication Shield</DialogTitle></DialogHeader>
          <div className="space-y-4">
            {twoFADialog.qrCode && <div className="flex justify-center p-4 bg-white rounded-lg border border-border"><img src={twoFADialog.qrCode} alt="QR" className="w-48 h-48" /></div>}
            <div className="p-3 bg-surface-alt rounded-lg font-mono text-center">{twoFADialog.secret}</div>
            <div className="flex justify-center"><InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}><InputOTPGroup><InputOTPSlot index={0} /><InputOTPSlot index={1} /><InputOTPSlot index={2} /><InputOTPSlot index={3} /><InputOTPSlot index={4} /><InputOTPSlot index={5} /></InputOTPGroup></InputOTP></div>
          </div>
          <DialogFooter><Button onClick={handleVerify2FA} disabled={loading || otpCode.length !== 6} className="w-full bg-primary text-white">Enable Shield</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Settings;
