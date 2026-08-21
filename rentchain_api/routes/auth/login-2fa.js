const express = require('express');
const otplib = require('otplib');
const { db } = require('../../db');
const { verifyPassword, createAccessToken, createRefreshToken } = require('../../utils/helpers');
const { logAudit } = require('../../middleware/auth');
const router = express.Router();

const verifyOTP = (token, secret) => {
  if (otplib.verify) return otplib.verify({ token, secret });
  if (otplib.authenticator?.check) return otplib.authenticator.check(token, secret);
  throw new Error('otplib: check failed');
};

router.post('/auth/login-2fa', async (req, res) => {
  try {
    const { email, password, code, selected_profile } = req.body;
    const user = await db.collection('users').findOne({ email: email.toLowerCase() });

    if (!user || !(await verifyPassword(password, user.password_hash))) return res.status(401).json({ detail: 'Invalid credentials' });
    if (!user.totp_secret) return res.status(400).json({ detail: '2FA not enabled' });

    const isValid = verifyOTP(code, user.totp_secret);
    if (!isValid) return res.status(401).json({ detail: 'Invalid 2FA code' });

    let activeProfile = null;
    if (selected_profile) {
      if (user.role === 'admin' || user.role === 'agent') {
        const company = await db.collection('companies').findOne({ company_id: user.company_id });
        if (company && company.company_id === selected_profile) {
           activeProfile = { profile_id: company.company_id, type: 'agency', name: company.name, role: user.role, company_id: company.company_id };
        }
      } else if (user.role === 'tenant') {
        const acc = await db.collection('tenant_accounts').findOne({ user_id: user.user_id, tenant_id: selected_profile });
        if (acc) {
           const prop = await db.collection('properties').findOne({ property_id: acc.property_id });
           activeProfile = { profile_id: acc.tenant_id, type: 'property', name: prop ? prop.title : 'Property', role: 'tenant', property_id: acc.property_id, tenant_id: acc.tenant_id };
        }
      } else if (user.role === 'superadmin' && selected_profile === 'superadmin') {
        activeProfile = { profile_id: 'superadmin', type: 'system', name: 'RentChain SuperAdmin', role: 'superadmin' };
      }
    } else {
       if (user.role === 'superadmin') activeProfile = { profile_id: 'superadmin', type: 'system', name: 'RentChain SuperAdmin', role: 'superadmin' };
       else if (user.role === 'admin' || user.role === 'agent') activeProfile = { profile_id: user.company_id, type: 'agency', name: 'Agency', role: user.role, company_id: user.company_id };
       else if (user.role === 'tenant') {
         const acc = await db.collection('tenant_accounts').findOne({ user_id: user.user_id });
         if (acc) activeProfile = { profile_id: acc.tenant_id, type: 'property', name: 'Property', role: 'tenant', property_id: acc.property_id, tenant_id: acc.tenant_id };
       }
    }

    const accessToken = createAccessToken(user.user_id, user.email, user.role, activeProfile ? activeProfile.profile_id : null);
    res.cookie('access_token', accessToken, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 86400000, path: '/' });
    res.cookie('refresh_token', createRefreshToken(user.user_id), { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 604800000, path: '/' });
    if (activeProfile) {
       res.cookie('active_profile', JSON.stringify(activeProfile), { httpOnly: false, secure: false, sameSite: 'lax', maxAge: 86400000, path: '/' });
    }

    await logAudit(user.user_id, user.email, 'login_2fa', 'auth', null, {}, req.ip);
    res.json({ user_id: user.user_id, email: user.email, name: user.name, role: user.role, status: user.status, has_2fa: true, active_profile: activeProfile });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;