const express = require('express');
const { db } = require('../../db');
const { hashPassword, createAccessToken, createRefreshToken, generateUUID, updatePropertyStatus } = require('../../utils/helpers');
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

    if (!companyId && role !== 'admin') return res.status(400).json({ detail: 'Agency context is required for registration' });

    if (await db.collection('users').findOne({ email: normalizedEmail, company_id: companyId })) {
      return res.status(400).json({ detail: 'Email already registered with this agency' });
    }

    if (role === 'tenant') {
      if (!property_id || !room_number) return res.status(400).json({ detail: 'Property ID and Room Number are required' });
      const preRegisteredTenant = await db.collection('tenants').findOne({ property_id, company_id: companyId, room_number: { $regex: new RegExp(`^${room_number}$`, 'i') } });
      if (!preRegisteredTenant) return res.status(403).json({ detail: 'No pre-registration record found.' });

      const regName = name.trim().toLowerCase();
      const tenantName = (preRegisteredTenant.full_name || preRegisteredTenant.name || '').trim().toLowerCase();
      if (regName !== tenantName) return res.status(403).json({ detail: 'Registration name does not match Landlord record.' });

      const existingAccount = await db.collection('tenant_accounts').findOne({ property_id, unit_number: { $regex: new RegExp(`^${room_number}$`, 'i') } });
      if (existingAccount) return res.status(400).json({ detail: 'This unit is already linked to an account.' });
    }

    const userId = generateUUID('user');
    const userDoc = {
      user_id: userId,
      company_id: companyId,
      email: normalizedEmail,
      password_hash: await hashPassword(password),
      name,
      phone_number: phone_number || null,
      role: ['guest', 'agent', 'tenant'].includes(role) ? role : 'guest',
      status: role === 'agent' ? 'pending' : 'active',
      has_2fa: false,
      totp_secret: null,
      created_at: new Date(),
      updated_at: new Date()
    };
    await db.collection('users').insertOne(userDoc);

    if (role === 'tenant') {
      const preRegisteredTenant = await db.collection('tenants').findOne({ property_id, company_id: companyId, room_number: { $regex: new RegExp(`^${room_number}$`, 'i') } });
      await db.collection('tenant_accounts').insertOne({
        account_id: generateUUID('tact'),
        user_id: userId,
        tenant_id: preRegisteredTenant.tenant_id,
        property_id,
        unit_number: room_number.toString(),
        registered_at: new Date()
      });
      await db.collection('tenants').updateOne(
        { property_id, room_number: { $regex: new RegExp(`^${room_number.toString()}$`, 'i') } },
        { $set: { user_id: userId, email: normalizedEmail, status: 'active' } }
      );
      await db.collection('properties').updateOne(
        { property_id, "rooms.room_number": room_number.toString() },
        { $set: { "rooms.$.status": 'occupied', "rooms.$.tenant_id": preRegisteredTenant.tenant_id, updated_at: new Date() } }
      );
      await updatePropertyStatus(property_id);
    }

    const accessToken = createAccessToken(userId, normalizedEmail, userDoc.role);
    res.cookie('access_token', accessToken, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 86400000, path: '/' });
    res.cookie('refresh_token', createRefreshToken(userId), { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 604800000, path: '/' });
    res.json({ user_id: userId, email: normalizedEmail, name, role: userDoc.role, status: userDoc.status, has_2fa: false });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;