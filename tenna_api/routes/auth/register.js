const express = require('express');
const { db } = require('../../db');
const { hashPassword, createAccessToken, createRefreshToken, generateUUID, updatePropertyStatus, getCookieOptions, sendNotificationEmail } = require('../../utils/helpers');
const router = Router = express.Router();

router.post('/auth/register', async (req, res) => {
  try {
    const { email, password, name, phone_number, role, property_id, room_number, agency_name } = req.body;
    const normalizedEmail = email.toLowerCase();
    let companyId = null;

    if (req.headers['x-subdomain']) {
      const company = await db.collection('companies').findOne({ subdomain: req.headers['x-subdomain'].toLowerCase() });
      if (company) companyId = company.company_id;
    } else if (agency_name) {
      const company = await db.collection('companies').findOne({ name: { $regex: new RegExp(`^${agency_name}$`, 'i') } });
      if (company) companyId = company.company_id;
    }

    if (!companyId && role !== 'admin') {
      const defaultCompany = await db.collection('companies').findOne({ status: 'active' }) || await db.collection('companies').findOne({});
      if (defaultCompany) {
        companyId = defaultCompany.company_id;
      } else {
        companyId = 'comp_default_rentchain';
      }
    }

    if (await db.collection('users').findOne({ email: normalizedEmail, company_id: companyId })) {
      return res.status(400).json({ detail: 'Email already registered with this agency' });
    }

    const assignedRole = (role && ['tenant', 'agent'].includes(role)) ? role : 'user';
    const initialStatus = assignedRole === 'agent' ? 'pending' : 'active';

    const userId = generateUUID('user');
    const userDoc = {
      user_id: userId,
      company_id: companyId,
      email: normalizedEmail,
      password_hash: await hashPassword(password),
      name,
      phone_number: phone_number || null,
      role: assignedRole,
      status: initialStatus,
      has_2fa: false,
      totp_secret: null,
      created_at: new Date(),
      updated_at: new Date()
    };
    await db.collection('users').insertOne(userDoc);

    // Auto-link if tenant was pre-registered by landlord or agent
    const pendingTenant = await db.collection('tenants').findOne({ email: normalizedEmail, status: 'pending_registration' });
    if (pendingTenant) {
      await db.collection('tenants').updateOne(
        { tenant_id: pendingTenant.tenant_id },
        { $set: { user_id: userId, status: 'active' } }
      );
      await db.collection('tenant_accounts').insertOne({
        account_id: generateUUID('tact'),
        user_id: userId,
        tenant_id: pendingTenant.tenant_id,
        property_id: pendingTenant.property_id,
        unit_number: pendingTenant.room_number,
        registered_at: new Date()
      });
      if (userDoc.role === 'user') {
        await db.collection('users').updateOne({ user_id: userId }, { $set: { role: 'tenant' } });
        userDoc.role = 'tenant';
      }
    } else if (property_id && room_number && userDoc.role === 'tenant') {
      const prop = await db.collection('properties').findOne({ property_id });
      if (prop) {
        const tenantId = generateUUID('tnt');
        await db.collection('tenants').insertOne({
          tenant_id: tenantId,
          company_id: prop.company_id || companyId,
          property_id,
          room_number: room_number.toString(),
          full_name: name,
          name,
          email: normalizedEmail,
          phone_number: phone_number || null,
          phone: phone_number || null,
          rent_amount: prop.price || 0,
          lease_start_date: new Date(),
          status: 'active',
          screening_score: 75,
          payment_history: [],
          user_id: userId,
          created_at: new Date()
        });
        await db.collection('tenant_accounts').insertOne({
          account_id: generateUUID('tact'),
          user_id: userId,
          tenant_id: tenantId,
          property_id,
          unit_number: room_number.toString(),
          registered_at: new Date()
        });
      }
    }

    if (initialStatus === 'pending') {
      sendNotificationEmail({
        to: normalizedEmail,
        subject: 'Tenna Registration Received (Pending Approval)',
        badge: 'Pending Approval',
        title: `Welcome, ${name || 'Agent'}!`,
        message: 'Your account registration has been received and is awaiting administrator approval. We will email you once activated.'
      }).catch(() => {});

      const agencyAdmin = await db.collection('users').findOne({ company_id: companyId, role: 'admin', status: 'active' });
      if (agencyAdmin?.email) {
        sendNotificationEmail({
          to: agencyAdmin.email,
          subject: `New User Awaiting Approval: ${name || normalizedEmail}`,
          badge: 'User Approval Required',
          title: 'New Account Pending Activation',
          message: `<strong>${name || normalizedEmail}</strong> (${assignedRole}) registered under your agency and is awaiting approval.`,
          ctaText: 'Manage Users',
          ctaPath: '/dashboard/users'
        }).catch(() => {});
      }
    } else {
      sendNotificationEmail({
        to: normalizedEmail,
        subject: 'Welcome to Tenna Kenya!',
        badge: '✓ Account Ready',
        title: `Welcome, ${name || 'Member'}!`,
        message: 'Your Tenna Kenya account is active and ready to use.',
        ctaText: 'Open Dashboard',
        ctaPath: '/dashboard'
      }).catch(() => {});
    }

    const accessToken = createAccessToken(userId, normalizedEmail, userDoc.role);
    res.cookie('access_token', accessToken, getCookieOptions(86400000, true));
    res.cookie('refresh_token', createRefreshToken(userId), getCookieOptions(604800000, true));
    res.json({ user_id: userId, email: normalizedEmail, name, role: userDoc.role, status: userDoc.status, has_2fa: false, token: accessToken });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;