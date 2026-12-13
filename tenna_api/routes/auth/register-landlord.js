const express = require('express');
const { db } = require('../../db');
const { hashPassword, createAccessToken, generateUUID, generateSubdomain, sendEmail, sendNotificationEmail, getCookieOptions } = require('../../utils/helpers');
const router = express.Router();

router.post('/auth/register-landlord', async (req, res) => {
  try {
    const { email, password, name, phone_number, company_name } = req.body;
    if (!company_name || !email || !password) {
      return res.status(400).json({ detail: 'Company name, Email, and Password are required' });
    }
    const normalizedEmail = email.toLowerCase();
    const subdomain = generateSubdomain(company_name);

    if (await db.collection('users').findOne({ email: normalizedEmail })) {
      return res.status(400).json({ detail: 'Email already registered' });
    }
    if (await db.collection('companies').findOne({ subdomain })) {
      return res.status(400).json({ detail: `Subdomain '${subdomain}' is already taken. Please try a different company name.` });
    }

    const companyId = generateUUID('comp');
    const userId = generateUUID('user');

    await db.collection('companies').insertOne({
      company_id: companyId,
      name: company_name,
      subdomain,
      status: 'pending',
      created_at: new Date(),
      updated_at: new Date()
    });

    const userDoc = {
      user_id: userId,
      company_id: companyId,
      email: normalizedEmail,
      password_hash: await hashPassword(password),
      name,
      phone_number: phone_number || null,
      role: 'admin',
      status: 'pending',
      has_2fa: false,
      created_at: new Date(),
      updated_at: new Date()
    };
    await db.collection('users').insertOne(userDoc);

    try {
      await sendEmail({
        to: normalizedEmail,
        subject: 'Welcome to Tenna - Registration Received!',
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h1 style="color: #10b981; margin: 0;">Tenna Kenya</h1>
            <h2>Hello ${name},</h2>
            <p>Thank you for registering <strong>${company_name}</strong> on Tenna! Your agency is pending SuperAdmin approval.</p>
          </div>
        `
      });
    } catch (e) {}

    if (process.env.ADMIN_EMAIL) {
      sendNotificationEmail({
        to: process.env.ADMIN_EMAIL,
        subject: `New Agency Registered: ${company_name}`,
        badge: 'Approval Required',
        title: 'New Agency Registration',
        message: `<strong>${company_name}</strong> (${normalizedEmail}) just registered and is awaiting activation.`,
        ctaText: 'Review Agencies',
        ctaPath: '/dashboard/companies'
      }).catch(() => {});
    }

    const accessToken = createAccessToken(userId, normalizedEmail, 'admin');
    res.cookie('access_token', accessToken, getCookieOptions(86400000, true));
    res.json({ user_id: userId, email: normalizedEmail, name, role: 'admin', status: 'pending', company_id: companyId });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;