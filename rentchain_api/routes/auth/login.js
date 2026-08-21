const express = require('express');
const { db } = require('../../db');
const { verifyPassword, createAccessToken, createRefreshToken } = require('../../utils/helpers');
const { logAudit } = require('../../middleware/auth');
const router = express.Router();

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password, selected_profile } = req.body || {};
    if (!email || !password) return res.status(400).json({ detail: 'Email and password are required' });
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ detail: 'Email and password must be strings' });
    }
    const normalizedEmail = email.toLowerCase();
    const identifier = `${req.ip}:${normalizedEmail}`;

    const attempt = await db.collection('login_attempts').findOne({ identifier });
    if (attempt && attempt.count >= 5 && attempt.lockout_until > new Date()) {
      return res.status(429).json({ detail: 'Too many failed attempts. Try again later.' });
    }

    const user = await db.collection('users').findOne({ email: normalizedEmail });
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      await db.collection('login_attempts').updateOne({ identifier }, { $inc: { count: 1 }, $set: { lockout_until: new Date(Date.now() + 900000) } }, { upsert: true });
      return res.status(401).json({ detail: 'Invalid email or password' });
    }

    if (user.status === 'frozen' || user.status === 'deleted') return res.status(403).json({ detail: 'Account status restricted' });

    let profiles = [];
    if (user.role === 'superadmin') {
      profiles.push({ profile_id: 'superadmin', type: 'system', name: 'RentChain SuperAdmin', role: 'superadmin' });
    } else if (user.role === 'admin' || user.role === 'agent') {
      const company = await db.collection('companies').findOne({ company_id: user.company_id });
      if (company) profiles.push({ profile_id: company.company_id, type: 'agency', name: company.name, role: user.role, company_id: company.company_id });
    } else if (user.role === 'tenant') {
      const tenantAccounts = await db.collection('tenant_accounts').find({ user_id: user.user_id }).toArray();
      for (const acc of tenantAccounts) {
        const prop = await db.collection('properties').findOne({ property_id: acc.property_id });
        if (prop) profiles.push({ profile_id: acc.tenant_id, type: 'property', name: prop.title, role: 'tenant', property_id: acc.property_id, tenant_id: acc.tenant_id });
      }
    }

    if (profiles.length === 0) return res.status(403).json({ detail: 'No active access profiles found for this account.' });

    let activeProfile = null;
    if (selected_profile) {
      activeProfile = profiles.find(p => p.profile_id === selected_profile);
      if (!activeProfile) return res.status(400).json({ detail: 'Invalid profile selection.' });
    } else if (profiles.length > 1) {
      return res.json({ requires_selection: true, profiles });
    } else {
      activeProfile = profiles[0];
    }

    if (user.has_2fa && user.totp_secret) return res.json({ requires_2fa: true, email: normalizedEmail, selected_profile: activeProfile.profile_id });

    await db.collection('login_attempts').deleteOne({ identifier });
    const accessToken = createAccessToken(user.user_id, normalizedEmail, user.role, activeProfile.profile_id);
    const refreshToken = createRefreshToken(user.user_id);

    res.cookie('access_token', accessToken, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 86400000, path: '/' });
    res.cookie('refresh_token', refreshToken, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 604800000, path: '/' });
    res.cookie('active_profile', JSON.stringify(activeProfile), { httpOnly: false, secure: false, sameSite: 'lax', maxAge: 86400000, path: '/' });

    await logAudit(user.user_id, normalizedEmail, 'login', 'auth', null, {}, req.ip);
    res.json({ user_id: user.user_id, email: normalizedEmail, name: user.name, role: user.role, status: user.status, has_2fa: user.has_2fa, active_profile: activeProfile });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;