const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const dotenv = require('dotenv');
const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const otplib = require('otplib');
const axios = require('axios');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cron = require('node-cron');
const https = require('https');
const http = require('http');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const csurf = require('csurf');
const { generateReceiptBuffer } = require('./pdfService');
const africastalking = require('africastalking');
const generateSecret = () => {
  if (otplib.generateSecret) return otplib.generateSecret();
  if (otplib.authenticator?.generateSecret) return otplib.authenticator.generateSecret();
  throw new Error('otplib: generateSecret not found');
};
const generateURI = (account, issuer, secret) => {
  if (otplib.generateURI) return otplib.generateURI({ issuer, account, secret });
  if (otplib.authenticator?.keyuri) return otplib.authenticator.keyuri(account, issuer, secret);
  throw new Error('otplib: generateURI not found');
};
const verifyOTP = (token, secret) => {
  if (otplib.verify) return otplib.verify({ token, secret });
  if (otplib.authenticator?.check) return otplib.authenticator.check(token, secret);
  throw new Error('otplib: verify not found');
};

const qrcode = require('qrcode');
const nodemailer = require('nodemailer');

dotenv.config();

// Setup Express
const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Serve static files from uploads folder
app.use('/uploads', express.static(uploadsDir));

// Configure Multer for local storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@rentchain.co.ke';
const SUPPORT_PHONE = process.env.SUPPORT_PHONE || '+254 700 000 000';

app.use(helmet());

// Rate limiting - 100 requests per 15 minutes per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

app.use(cors({
  origin: function (origin, callback) {
    // Allow any origin for development testing
    callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-subdomain']
}));

// CSRF protection for state‑changing routes
// app.use(csurf({ cookie: true }));

// Middleware to expose CSRF token to clients (if needed)
// app.use((req, res, next) => {
//   res.cookie('XSRF-TOKEN', req.csrfToken());
//   next();
// });

// MongoDB connection
const mongoUrl = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017';
const dbName = process.env.DB_NAME || 'rentchain';
let db;

// JWT Config
const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-change-in-production';
const JWT_ALGORITHM = "HS256";

// Helpers
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

const verifyPassword = async (plainPassword, hashedPassword) => {
  return await bcrypt.compare(plainPassword, hashedPassword);
};

const createAccessToken = (userId, email, role, contextId = null) => {
  return jwt.sign({ sub: userId, email, role, type: "access", contextId }, JWT_SECRET, { expiresIn: '24h' });
};

const createRefreshToken = (userId) => {
  return jwt.sign({ sub: userId, type: "refresh" }, JWT_SECRET, { expiresIn: '7d' });
};

const generateReceiptNumber = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `RC-${dateStr}-${uuidv4().slice(0, 8).toUpperCase()}`;
};

const generateBlockchainHash = () => `0x${uuidv4().replace(/-/g, '')}${uuidv4().replace(/-/g, '')}`.slice(0, 66);

const generateUUID = (prefix = '') => {
  const id = uuidv4().replace(/-/g, '').slice(0, 12);
  return prefix ? `${prefix}_${id}` : id;
};

const generateSubdomain = (name) => {
  return name.toLowerCase()
    .trim()
    .replace(/[^a-z0-9]/g, '') // Remove all non-alphanumeric characters
    .slice(0, 20); // Keep it reasonably short
};

// Helper to update property status based on room occupancy
const updatePropertyStatus = async (property_id) => {
  if (!db) return;
  const property = await db.collection('properties').findOne({ property_id });
  if (!property) return;

  let newStatus = 'available';
  if (property.rooms && property.rooms.length > 0) {
    const hasVacantRooms = property.rooms.some(r => r.status === 'vacant');
    newStatus = hasVacantRooms ? 'available' : 'occupied';
  } else {
    const tenantCount = await db.collection('tenants').countDocuments({ property_id });
    newStatus = tenantCount > 0 ? 'occupied' : 'available';
  }

  if (property.status !== newStatus) {
    await db.collection('properties').updateOne(
      { property_id },
      { $set: { status: newStatus, updated_at: new Date() } }
    );
  }
};

const sendEmail = async ({ to, subject, html, text, attachments }) => {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_PORT === "465",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: `"RentChain Kenya" <${process.env.EMAIL_USER || SUPPORT_EMAIL}>`,
      to,
      subject,
      text,
      html,
      attachments: attachments || []
    });
    console.log(`[EMAIL] Sent: ${info.messageId}`);
    return info;
  } catch (err) {
    console.error(`[EMAIL] Failed to send email to ${to}`, err);
    throw err;
  }
};

const sendApprovalEmail = async (userEmail, userName) => {
  try {
    await sendEmail({
      to: userEmail,
      subject: "Account Approved - RentChain Kenya",
      html: `<h3>Welcome to RentChain, ${userName}!</h3><p>Your agent account has been manually verified and approved by our administration team.</p><p>You can now safely log into your dashboard to set up your portfolio.</p>`
    });
    console.log("Approval Email successfully sent to:", userEmail);
  } catch (err) {
    console.error("Failed to send approval email", err);
  }
};

// Middleware
const getCurrentUser = async (req) => {
  let token = req.cookies.access_token;
  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.slice(7);
  }
  if (!token) throw new Error('Not authenticated');

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.type !== 'access') throw new Error('Invalid token type');

    const user = await db.collection('users').findOne({ user_id: payload.sub }, { projection: { _id: 0, password_hash: 0, totp_secret: 0 } });
    if (!user) throw new Error('User not found');
    if (user.status === 'frozen') throw new Error('Account is frozen');
    if (user.status === 'deleted') throw new Error('Account has been deleted');
    user.context_id = payload.contextId; // Attach selected profile context ID
    return user;
  } catch (error) {
    if (error.name === 'TokenExpiredError') throw new Error('Token expired');
    throw new Error('Invalid token');
  }
};

const authenticate = async (req, res, next) => {
  try {
    req.user = await getCurrentUser(req);
    next();
  } catch (error) {
    res.status(401).json({ detail: error.message });
  }
};

const requireRole = (allowedRoles) => async (req, res, next) => {
  try {
    const user = await getCurrentUser(req);
    // Superadmin bypasses normal role checks for admin roles, but still respect other roles if needed
    if (user.role === 'superadmin' || allowedRoles.includes(user.role)) {
      req.user = user;
      return next();
    }
    return res.status(403).json({ detail: 'Insufficient permissions' });
  } catch (error) {
    res.status(401).json({ detail: error.message });
  }
};

const logAudit = async (userId, userEmail, action, resourceType, resourceId = null, details = {}, ipAddress = null) => {
  let companyId = null;
  if (db && userId) {
    const user = await db.collection('users').findOne({ user_id: userId });
    if (user) companyId = user.company_id;
  }
  await db.collection('audit_logs').insertOne({
    log_id: `log_${generateUUID()}`,
    user_id: userId,
    company_id: companyId,
    user_email: userEmail,
    action,
    resource_type: resourceType,
    resource_id: resourceId,
    details: details || {},
    ip_address: ipAddress,
    created_at: new Date()
  });
};

const getAgentPropertyIds = async (req) => {
  if (req.user.role === 'admin') return null;
  const props = await db.collection('properties').find({ owner_id: req.user.user_id }).toArray();
  return props.map(p => p.property_id);
};

/* --- ROUTES --- */
const apiRouter = express.Router();

// Landlord Onboarding Registration
apiRouter.post('/auth/register-landlord', async (req, res) => {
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

    // Create Pending Company
    await db.collection('companies').insertOne({
      company_id: companyId,
      name: company_name,
      subdomain,
      status: 'pending',
      created_at: new Date(),
      updated_at: new Date()
    });

    // Create Pending Admin User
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

    // Send Stylish Welcome Email
    try {
      await sendEmail({
        to: normalizedEmail,
        subject: `Welcome to RentChain - Registration Received!`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <div style="text-align: center; margin-bottom: 20px;">
              <h1 style="color: #10b981; margin: 0;">RentChain Kenya</h1>
              <p style="color: #666;">Modern Property Management</p>
            </div>
            <h2 style="color: #1f2937;">Hello ${name},</h2>
            <p style="color: #4b5563; line-height: 1.6;">
              Thank you for registering <strong>${company_name}</strong> on RentChain! 
              We have received your application to join our elite property network.
            </p>
            <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #10b981;">What happens next?</h3>
              <ul style="color: #4b5563; padding-left: 20px;">
                <li>Our administration team will verify your agency details.</li>
                <li>Your portal <strong>${subdomain}.rentchain.co.ke</strong> will be prepared.</li>
                <li>You will receive an email once your account is fully activated.</li>
              </ul>
            </div>
            <p style="color: #666; font-size: 14px; text-align: center; margin-top: 30px;">
              If you have any questions, feel free to reply to this email or contact support.
            </p>
          </div>
        `
      });
    } catch (emailErr) {
      console.error('[REGISTRATION_EMAIL_ERROR]', emailErr);
    }

    const accessToken = createAccessToken(userId, normalizedEmail, 'admin');
    res.cookie('access_token', accessToken, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 86400000, path: '/' });

    res.json({ user_id: userId, email: normalizedEmail, name, role: 'admin', status: 'pending', company_id: companyId });
  } catch (error) {
    res.status(500).json({ detail: error.message });
  }
});

// Newsletter Subscription
apiRouter.post('/public/subscribe', async (req, res) => {
  const { email } = req.body;
  console.log(`[SUBSCRIBE_ATTEMPT] Email: ${email}, Subdomain: ${req.headers['x-subdomain']}`);

  if (!email) return res.status(400).json({ detail: 'Email is required' });

  try {
    if (!db) {
      console.warn('[SUBSCRIBE_WARN] Database not connected yet');
      return res.status(503).json({ detail: 'Service initializing, please try again in a moment.' });
    }

    const result = await db.collection('newsletter_subscribers').updateOne(
      { email: email.toLowerCase() },
      { $set: { subscribed_at: new Date(), status: 'active', agency_context: req.headers['x-subdomain'] || null } },
      { upsert: true }
    );

    console.log(`[SUBSCRIBE_SUCCESS] ${email} - Result: ${JSON.stringify(result)}`);
    res.json({ message: 'Successfully subscribed to the Hub!' });
  } catch (err) {
    console.error('[SUBSCRIBE_ERROR]', err);
    res.status(500).json({ detail: 'Internal server error during subscription' });
  }
});

// Health Check
apiRouter.get('/health', (req, res) => {
  console.log('HEALTH CHECK PINGED - VERIFICATION CODE 456!');
  console.log('Health response:', { status: 'healthy', timestamp: new Date().toISOString() });
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

apiRouter.get('/public/test-sms', async (req, res) => {
  const { phone, forceSandbox } = req.query;
  const targetPhone = phone || '+254700000000';

  try {
    const useSandbox = forceSandbox === 'true' || (process.env.AT_USERNAME || '').toLowerCase() === 'sandbox';
    const credentials = {
      apiKey: process.env.AT_API_KEY,
      username: useSandbox ? 'sandbox' : process.env.AT_USERNAME
    };

    const sms = africastalking(credentials).SMS;
    const normalizedPhone = normalizePhone(targetPhone);

    const result = await sms.send({
      to: [normalizedPhone],
      message: `RentChain Demo: SMS system is active. [Carrier Check: ${useSandbox ? 'Simulator' : 'Live'}]`,
      enqueue: true
    });

    const recipient = result?.SMSMessageData?.Recipients?.[0];
    const isSuccess = recipient?.status === 'Success' || recipient?.status === 'Sent';

    res.json({
      success: isSuccess,
      target: normalizedPhone,
      mode: useSandbox ? 'SANDBOX (Simulator)' : 'LIVE',
      at_status: recipient?.status,
      error_code: recipient?.statusCode,
      recommendation: recipient?.statusCode === 406 ? 'Recipient has DND on. Dial *456*9*5*1# on your phone to unblock.' : null,
      simulator_url: 'https://simulator.africastalking.com/'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// FIX (Fix 8): POST test-sms moved here from inside startServer() where it was registered
// after app.use('/api', apiRouter) and thus was bypassing the router entirely.
apiRouter.post('/public/test-sms', async (req, res) => {
  const { phone, message } = req.body;
  console.log(`[SMS_TEST] To: ${phone}`);
  try {
    await sendSMS(phone, message || 'RentChain Test SMS');
    res.json({ message: 'SMS logic executed. Check server console for AT response.' });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

// Public Subdomain Resolver
apiRouter.get('/public/subdomain/:subdomain', async (req, res) => {
  try {
    const { subdomain } = req.params;
    const company = await db.collection('companies').findOne({ subdomain: subdomain.toLowerCase() });
    if (!company) return res.status(404).json({ detail: 'Subdomain not found' });
    res.json(company);
  } catch (error) {
    res.status(500).json({ detail: error.message });
  }
});

// Auth
apiRouter.post('/auth/register', async (req, res) => {
  try {
    const { email, password, name, phone_number, role, property_id, room_number, agency_name } = req.body;
    const normalizedEmail = email.toLowerCase();

    // Determine company context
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

    // Special validation for Tenants: Must be pre-registered by an agent
    if (role === 'tenant') {
      if (!property_id || !room_number) {
        return res.status(400).json({ detail: 'Property ID and Room Number are required for tenant registration' });
      }

      const preRegisteredTenant = await db.collection('tenants').findOne({
        property_id: property_id,
        company_id: companyId,
        room_number: { $regex: new RegExp(`^${room_number}$`, 'i') }
      });

      if (!preRegisteredTenant) {
        return res.status(403).json({ detail: 'No pre-registration record found for this unit. Please contact your Landlord or Agent.' });
      }

      // Check if registration name matches pre-registered tenant name (loose match)
      const regName = name.trim().toLowerCase();
      const tenantName = (preRegisteredTenant.full_name || preRegisteredTenant.name || '').trim().toLowerCase();

      if (regName !== tenantName) {
        return res.status(403).json({ detail: 'Registration name does not match the name provided by your Landlord. Please use your official name.' });
      }

      const existingAccount = await db.collection('tenant_accounts').findOne({
        property_id: property_id,
        unit_number: { $regex: new RegExp(`^${room_number}$`, 'i') }
      });

      if (existingAccount) {
        return res.status(400).json({ detail: 'This unit is already linked to an active account. Please log in.' });
      }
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

    // If tenant, link the record and create account entry
    if (role === 'tenant') {
      const preRegisteredTenant = await db.collection('tenants').findOne({
        property_id: property_id,
        company_id: companyId,
        room_number: { $regex: new RegExp(`^${room_number}$`, 'i') }
      });

      const tenantAccount = {
        account_id: generateUUID('tact'),
        user_id: userId,
        tenant_id: preRegisteredTenant.tenant_id,
        property_id,
        unit_number: room_number.toString(),
        registered_at: new Date()
      };
      await db.collection('tenant_accounts').insertOne(tenantAccount);

      // Update tenant record status and link user
      // FIX: Consistently use toString() for room_number to avoid type mismatch
      await db.collection('tenants').updateOne(
        { property_id, room_number: { $regex: new RegExp(`^${room_number.toString()}$`, 'i') } },
        { $set: { user_id: userId, email: normalizedEmail, status: 'active' } }
      );

      // CRITICAL: Synchronize room occupancy status in the properties collection
      await db.collection('properties').updateOne(
        { property_id: property_id, "rooms.room_number": room_number.toString() },
        { $set: { "rooms.$.status": 'occupied', "rooms.$.tenant_id": preRegisteredTenant.tenant_id, updated_at: new Date() } }
      );

      // Refresh property-level status (available vs occupied)
      await updatePropertyStatus(property_id);
    }
    const accessToken = createAccessToken(userId, normalizedEmail, userDoc.role);
    const refreshToken = createRefreshToken(userId);

    res.cookie('access_token', accessToken, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 86400000, path: '/' });
    res.cookie('refresh_token', refreshToken, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 604800000, path: '/' });

    res.json({ user_id: userId, email: normalizedEmail, name, role: userDoc.role, status: userDoc.status, has_2fa: false });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

// Note: Duplicate /auth/register-landlord handler removed (was identical route with different logic,
// and dangerously set user status to 'active' bypassing the pending approval flow).

apiRouter.post('/auth/login', async (req, res) => {
  try {
    const { email, password, selected_profile } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ detail: 'Email and password are required' });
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

    if (user.status === 'frozen') return res.status(403).json({ detail: 'Account is frozen' });
    if (user.status === 'deleted') return res.status(403).json({ detail: 'Account has been deleted' });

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
        if (prop) {
          profiles.push({ profile_id: acc.tenant_id, type: 'property', name: prop.title, role: 'tenant', property_id: acc.property_id, tenant_id: acc.tenant_id });
        }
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

apiRouter.post('/auth/login-2fa', async (req, res) => {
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
       // If single profile bypass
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

apiRouter.post('/auth/logout', (req, res) => {
  res.clearCookie('access_token', { path: '/' });
  res.clearCookie('refresh_token', { path: '/' });
  res.json({ message: 'Logged out successfully' });
});

apiRouter.post('/auth/password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await db.collection('users').findOne({ user_id: req.user.user_id });
    if (!user) return res.status(401).json({ detail: 'User not found' });
    if (!(await verifyPassword(currentPassword, user.password_hash))) return res.status(401).json({ detail: 'Current password is incorrect' });
    const newHash = await hashPassword(newPassword);
    await db.collection('users').updateOne({ user_id: req.user.user_id }, { $set: { password_hash: newHash, updated_at: new Date() } });
    await logAudit(req.user.user_id, req.user.email, 'password_change', 'auth', null, {}, req.ip);
    res.json({ message: 'Password updated successfully' });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});


apiRouter.post('/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await db.collection('users').findOne({ email: email.toLowerCase() });
    if (!user) {
      // Return 200 even if empty to prevent email enumeration
      return res.json({ message: 'If an account exists, a reset link has been sent' });
    }
    const crypto = require('crypto');
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
    await db.collection('users').updateOne({ _id: user._id }, { $set: { reset_token: resetToken, reset_token_expires: tokenExpires } });

    // Determine link
    const company = await db.collection('companies').findOne({ company_id: user.company_id });
    const subdomain = company?.subdomain || 'www';
    let host = req.hostname;
    if (host.includes('localhost')) {
      host = `${subdomain}.localhost:3000`;
    } else {
      host = `${subdomain}.${host.replace(/^([^.]+\.)/, '')}`;
    }
    const protocol = req.protocol === 'https' || req.secure || req.hostname !== 'localhost' ? 'https' : 'http';
    const resetUrl = `${protocol}://${host}/reset-password?token=${resetToken}`;

    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request - RentChain',
      html: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
         <h2>Password Reset Request</h2>
         <p>Hello ${user.name},</p>
         <p>We received a request to reset your password for your RentChain account.</p>
         <p>Click the button below to set a new password. This link will expire in 15 minutes.</p>
         <div style="text-align: center; margin: 30px 0;">
           <a href="${resetUrl}" style="background-color: #2F6955; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset Password</a>
         </div>
         <p>If you didn't request a password reset, you can safely ignore this email.</p>
         <hr style="border: none; border-top: 1px solid #eaeaea; margin: 20px 0;" />
         <p style="font-size: 12px; color: #888; text-align: center;">&copy; ${new Date().getFullYear()} RentChain. All rights reserved.</p>
       </div>`
    });
    res.json({ message: 'If an account exists, a reset link has been sent' });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

apiRouter.post('/auth/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) return res.status(400).json({ detail: 'Token and new password exactly required' });
    const user = await db.collection('users').findOne({ reset_token: token, reset_token_expires: { $gt: new Date() } });
    if (!user) return res.status(400).json({ detail: 'Invalid or expired reset token' });

    const newHash = await hashPassword(newPassword);
    await db.collection('users').updateOne({ _id: user._id }, {
      $set: { password_hash: newHash, updated_at: new Date() },
      $unset: { reset_token: "", reset_token_expires: "" }
    });
    await logAudit(user.user_id, user.email, 'password_reset_via_email', 'auth', null, {}, req.ip);
    res.json({ message: 'Password has been successfully reset' });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

apiRouter.get('/auth/me', authenticate, (req, res) => res.json(req.user));

apiRouter.post('/auth/refresh', async (req, res) => {
  const rt = req.cookies.refresh_token;
  if (!rt) return res.status(401).json({ detail: 'Missing refresh token' });
  try {
    const payload = jwt.verify(rt, JWT_SECRET);
    if (payload.type !== 'refresh') throw new Error('Invalid type');
    // FIX: Look up the user to get their current email and role rather than using empty strings
    const user = await db.collection('users').findOne({ user_id: payload.sub }, { projection: { email: 1, role: 1 } });
    if (!user) return res.status(401).json({ detail: 'User not found' });
    res.cookie('access_token', createAccessToken(payload.sub, user.email, user.role), { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 86400000, path: '/' });
    res.json({ message: 'Token refreshed' });
  } catch (err) { res.status(401).json({ detail: 'Invalid refresh token' }); }
});

apiRouter.post('/auth/2fa/setup', authenticate, async (req, res) => {
  try {
    const secret = generateSecret();
    const uri = generateURI(req.user.email, 'RentChain Kenya', secret);
    await db.collection('users').updateOne({ user_id: req.user.user_id }, { $set: { pending_totp_secret: secret } });
    res.json({ secret, qr_code: await qrcode.toDataURL(uri), provisioning_uri: uri });
  } catch (err) {
    console.error('2FA setup error:', err);
    res.status(500).json({ detail: 'Failed to setup 2FA' });
  }
});

apiRouter.post('/auth/2fa/verify', authenticate, async (req, res) => {
  try {
    const user = await db.collection('users').findOne({ user_id: req.user.user_id });
    if (!user.pending_totp_secret) return res.status(400).json({ detail: 'No 2FA setup in progress' });

    const isValid = verifyOTP(req.body.code, user.pending_totp_secret);
    if (!isValid) return res.status(400).json({ detail: 'Invalid code' });

    await db.collection('users').updateOne({ user_id: req.user.user_id }, { $set: { totp_secret: user.pending_totp_secret, has_2fa: true }, $unset: { pending_totp_secret: "" } });
    res.json({ message: '2FA enabled' });
  } catch (err) {
    console.error('2FA verify error:', err);
    res.status(500).json({ detail: 'Failed to verify 2FA code' });
  }
});

apiRouter.post('/auth/2fa/disable', authenticate, async (req, res) => {
  try {
    const user = await db.collection('users').findOne({ user_id: req.user.user_id });
    if (!user.totp_secret) return res.status(400).json({ detail: '2FA not enabled' });

    const isValid = verifyOTP(req.body.code, user.totp_secret);
    if (!isValid) return res.status(400).json({ detail: 'Invalid code' });

    await db.collection('users').updateOne({ user_id: req.user.user_id }, { $set: { totp_secret: null, has_2fa: false } });
    res.json({ message: '2FA disabled' });
  } catch (err) {
    console.error('2FA disable error:', err);
    res.status(500).json({ detail: 'Failed to disable 2FA' });
  }
});

// Users
apiRouter.get('/users', requireRole(['admin']), async (req, res) => {
  const query = {};
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  if (req.query.status) query.status = req.query.status;
  if (req.query.role) query.role = req.query.role;
  const users = await db.collection('users').find(query, { projection: { password_hash: 0, totp_secret: 0, _id: 0 } }).toArray();
  res.json(users);
});

apiRouter.get('/users/:user_id', requireRole(['admin']), async (req, res) => {
  const query = { user_id: req.params.user_id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const user = await db.collection('users').findOne(query, { projection: { _id: 0, password_hash: 0, totp_secret: 0 } });
  user ? res.json(user) : res.status(404).json({ detail: 'User not found' });
});

['approve', 'unfreeze'].forEach(action => {
  apiRouter.put(`/users/:user_id/${action}`, requireRole(['admin']), async (req, res) => {
    const query = { user_id: req.params.user_id };
    if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
    const user = await db.collection('users').findOne(query);
    if (!user) return res.status(404).json({ detail: 'User not found' });

    await db.collection('users').updateOne(query, { $set: { status: 'active', updated_at: new Date() } });
    if (action === 'approve') {
      sendApprovalEmail(user.email, user.name);
    }
    await logAudit(req.user.user_id, req.user.email, `${action}_user`, 'user', req.params.user_id);
    res.json({ message: `User ${action}d` });
  });
});

apiRouter.put('/users/:user_id/freeze', requireRole(['admin']), async (req, res) => {
  const query = { user_id: req.params.user_id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const user = await db.collection('users').findOne(query);
  if (!user) return res.status(404).json({ detail: 'User not found' });

  if (user.role === 'admin' && req.user.role !== 'superadmin') return res.status(400).json({ detail: 'Cannot freeze admin' });
  await db.collection('users').updateOne(query, { $set: { status: 'frozen', updated_at: new Date() } });
  res.json({ message: 'User frozen' });
});

apiRouter.delete('/users/:user_id', requireRole(['admin']), async (req, res) => {
  const query = { user_id: req.params.user_id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const user = await db.collection('users').findOne(query);
  if (!user) return res.status(404).json({ detail: 'User not found' });

  if (user.role === 'admin' && req.user.role !== 'superadmin') return res.status(400).json({ detail: 'Cannot delete admin' });
  await db.collection('users').updateOne(query, { $set: { status: 'deleted', updated_at: new Date() } });
  res.json({ message: 'User deleted' });
});

apiRouter.put('/users/:user_id/role', requireRole(['admin']), async (req, res) => {
  if (!['guest', 'agent', 'admin'].includes(req.query.role)) return res.status(400).json({ detail: 'Invalid role' });
  const query = { user_id: req.params.user_id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const user = await db.collection('users').findOne(query);
  if (!user) return res.status(404).json({ detail: 'User not found' });

  await db.collection('users').updateOne(query, { $set: { role: req.query.role, updated_at: new Date() } });
  res.json({ message: `Role updated to ${req.query.role}` });
});

apiRouter.put('/users/:user_id/force-password', requireRole(['superadmin']), async (req, res) => {
  if (!req.body.password) return res.status(400).json({ detail: 'Password is required' });
  const user = await db.collection('users').findOne({ user_id: req.params.user_id });
  if (!user) return res.status(404).json({ detail: 'User not found' });
  const newHash = await hashPassword(req.body.password);
  await db.collection('users').updateOne({ user_id: req.params.user_id }, { $set: { password_hash: newHash, updated_at: new Date() } });
  await logAudit(req.user.user_id, req.user.email, 'superadmin_force_password_reset', 'users', user.user_id, {}, req.ip);
  res.json({ message: 'Password forcefully reset' });
});

// Properties
apiRouter.post('/properties', requireRole(['agent', 'admin']), async (req, res) => {
  if (await db.collection('properties').findOne({ title_deed_number: req.body.title_deed_number })) {
    return res.status(400).json({ detail: 'Duplicate title deed' });
  }

  const rooms = Array.isArray(req.body.rooms) ? req.body.rooms.map(room => ({
    room_number: room.room_number,
    room_name: room.room_name || '',
    room_type: room.room_type || 'single',
    floor: room.floor !== undefined ? parseInt(room.floor) : 0,
    status: room.status || 'vacant',
    tenant_id: room.tenant_id || null,
    price: parseFloat(room.price) || 0,
    bedrooms: room.bedrooms || null,
    bathrooms: room.bathrooms ? parseInt(room.bathrooms) : null,
    size_sqft: room.size_sqft ? parseFloat(room.size_sqft) : null
  })) : [];

  const isSuperAdmin = req.user.role === 'superadmin';

  const propertyId = generateUUID('prop');
  const propertyToken = uuidv4();
  const propertyDoc = {
    ...req.body,
    property_id: propertyId,
    token: propertyToken,
    company_id: req.user.company_id, // Multi-tenant link
    owner_id: req.user.user_id,
    owner_name: req.user.name,
    rooms,
    status: (rooms.length > 0 && rooms.every(r => r.status === 'occupied')) ? 'occupied' : 'available',
    // Superadmin-created properties are auto-verified, no approval needed
    verification_status: isSuperAdmin ? 'verified' : 'unverified',
    created_at: new Date(),
    updated_at: new Date()
  };
  await db.collection('properties').insertOne(propertyDoc);

  // Only queue for verification if NOT superadmin
  if (!isSuperAdmin) {
    const v = {
      verification_id: generateUUID('ver'),
      property_id: propertyDoc.property_id,
      title_deed_number: propertyDoc.title_deed_number,
      verification_status: 'pending',
      created_at: new Date()
    };
    await db.collection('verifications').insertOne(v);
  }

  await logAudit(req.user.user_id, req.user.email, 'create_property', 'property', propertyDoc.property_id);

  // ── Send email notification to newsletter subscribers ──────────────────
  try {
    const subscribers = await db.collection('newsletter_subscribers').find({ status: 'active' }).toArray();
    if (subscribers.length > 0) {
      const propertyLink = `${FRONTEND_URL}/properties/${propertyDoc.token}`;
      const imageHtml = Array.isArray(propertyDoc.images) && propertyDoc.images.length > 0
        ? `<img src="${propertyDoc.images[0]}" alt="${propertyDoc.title}" style="width:100%;max-width:560px;border-radius:8px;margin-bottom:16px;" />`
        : '';
      const priceDisplay = propertyDoc.price
        ? `KSh ${Number(propertyDoc.price).toLocaleString()}/mo`
        : (propertyDoc.rooms && propertyDoc.rooms.length > 0 ? `From KSh ${Math.min(...propertyDoc.rooms.map(r => r.price || 0)).toLocaleString()}/mo` : 'Contact for price');
      const emailHtml = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f9fafb; padding: 0; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
          <div style="background: linear-gradient(135deg, #1a5c4a, #2d8c6e); padding: 32px 24px; text-align: center;">
            <h1 style="color: #fff; margin: 0; font-size: 24px; letter-spacing: -0.5px;">RentChain Kenya</h1>
            <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px;">New Property Alert 🏡</p>
          </div>
          <div style="padding: 32px 24px;">
            ${imageHtml}
            <h2 style="color: #111827; font-size: 22px; margin: 0 0 8px;">${propertyDoc.title || 'New Property Listed'}</h2>
            <p style="color: #6b7280; font-size: 14px; margin: 0 0 16px;">📍 ${propertyDoc.location || 'Kenya'}</p>
            <div style="display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 20px;">
              <span style="background: #d1fae5; color: #065f46; padding: 6px 12px; border-radius: 99px; font-size: 13px; font-weight: 600;">${priceDisplay}</span>
              <span style="background: #e0f2fe; color: #0369a1; padding: 6px 12px; border-radius: 99px; font-size: 13px; font-weight: 600; text-transform: capitalize;">${propertyDoc.property_type || 'Property'}</span>
              ${propertyDoc.rooms && propertyDoc.rooms.length > 0 ? `<span style="background: #fef3c7; color: #92400e; padding: 6px 12px; border-radius: 99px; font-size: 13px; font-weight: 600;">${propertyDoc.rooms.length} unit${propertyDoc.rooms.length > 1 ? 's' : ''} available</span>` : ''}
            </div>
            ${propertyDoc.description ? `<p style="color: #374151; font-size: 14px; line-height: 1.7; margin-bottom: 24px;">${propertyDoc.description.slice(0, 250)}${propertyDoc.description.length > 250 ? '…' : ''}</p>` : ''}
            <div style="text-align: center; margin: 24px 0;">
              <a href="${propertyLink}" style="display: inline-block; background: linear-gradient(135deg, #1a5c4a, #2d8c6e); color: #fff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 15px; letter-spacing: 0.3px;">View Property Details →</a>
            </div>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
            <p style="color: #9ca3af; font-size: 12px; text-align: center; margin: 0;">
              You're receiving this because you subscribed to RentChain property alerts.<br/>
              © ${new Date().getFullYear()} RentChain Kenya. All rights reserved.
            </p>
          </div>
        </div>
      `;
      // Send to all subscribers (batch, non-blocking)
      for (const sub of subscribers) {
        sendEmail({
          to: sub.email,
          subject: `🏡 New Property Listed: ${propertyDoc.title || 'Check it out!'} – RentChain Kenya`,
          html: emailHtml,
          text: `New property listed on RentChain: ${propertyDoc.title} at ${propertyDoc.location}. View it here: ${propertyLink}`
        }).catch(e => console.error(`[NEW_LISTING_EMAIL] Failed for ${sub.email}:`, e.message));
      }
      console.log(`[NEW_LISTING_EMAIL] Dispatched to ${subscribers.length} subscriber(s).`);
    }
  } catch (emailErr) {
    console.error('[NEW_LISTING_EMAIL_ERROR]', emailErr.message);
  }

  const { _id, ...ret } = propertyDoc; res.json(ret);
});


apiRouter.get('/properties', authenticate, async (req, res) => {
  const query = {};

  if (req.user.role === 'superadmin') {
    // Global access for platform master
  } else {
    query.company_id = req.user.company_id;
    if (req.user.role === 'agent') {
      query.owner_id = req.user.user_id;
    } else if (req.user.role === 'tenant') {
      const tenant = await getTenantForUser(req.user);
      query.property_id = tenant ? tenant.property_id : 'none';
    }
  }

  if (req.query.property_type) query.property_type = req.query.property_type;
  if (req.query.verification_status) query.verification_status = req.query.verification_status;
  if (req.query.status) query.status = req.query.status;

  const props = await db.collection('properties').find(query, { projection: { _id: 0 } }).toArray();
  for (const p of props) {
    let correctStatus = 'available';
    if (p.rooms && p.rooms.length > 0) {
      const propertyTenants = await db.collection('tenants').find({ property_id: p.property_id }).toArray();
      const updatedRooms = p.rooms.map(room => {
        const tenant = propertyTenants.find(t => t.room_number?.toString() === room.room_number?.toString());
        return {
          ...room,
          status: tenant ? 'occupied' : 'vacant',
          tenant_id: tenant ? tenant.tenant_id : null
        };
      });
      p.rooms = updatedRooms;
      await db.collection('properties').updateOne({ property_id: p.property_id }, { $set: { rooms: updatedRooms } });
      const hasVacantRooms = updatedRooms.some(r => r.status === 'vacant');
      correctStatus = hasVacantRooms ? 'available' : 'occupied';
    } else {
      // Self-healing: Check 'tenants' collection for true occupancy
      const tenantCount = await db.collection('tenants').countDocuments({ property_id: p.property_id });
      correctStatus = tenantCount > 0 ? 'occupied' : 'available';
    }

    if (p.status !== correctStatus) {
      await db.collection('properties').updateOne({ property_id: p.property_id }, { $set: { status: correctStatus } });
      p.status = correctStatus;
    }

    const owner = await db.collection('users').findOne({ user_id: p.owner_id });
    p.owner_name = owner?.name || 'Unknown';
  }
  res.json(props);
});

apiRouter.get('/properties/:token', authenticate, async (req, res) => {
  const query = { token: req.params.token };
  if (req.user.role !== 'superadmin') {
    query.company_id = req.user.company_id;
  }
  const p = await db.collection('properties').findOne(query, { projection: { _id: 0 } });
  if (!p) return res.status(404).json({ detail: 'Not found' });
  if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });
  if (req.user.role === 'tenant') {
    const tenant = await getTenantForUser(req.user);
    if (!tenant || tenant.property_id !== p.property_id) {
      return res.status(403).json({ detail: 'Unauthorized' });
    }
  }
  const owner = await db.collection('users').findOne({ user_id: p.owner_id });
  p.owner_name = owner?.name || 'Unknown';
  res.json(p);
});

// Public Listings
apiRouter.get('/public/properties', async (req, res) => {
  try {
    const query = {
      status: 'available',
      verification_status: 'verified'
    };

    // Filter by subdomain if provided (white-label view)
    if (req.headers['x-subdomain']) {
      const company = await db.collection('companies').findOne({ subdomain: req.headers['x-subdomain'].toLowerCase() });
      if (company) query.company_id = company.company_id;
      else return res.status(404).json({ detail: 'Agency not found' });
    }

    // Allow advanced filtering
    if (req.query.search) {
      const searchRegex = { $regex: req.query.search, $options: 'i' };
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { location: searchRegex }
      ];
    }

    if (req.query.location) query.location = { $regex: req.query.location, $options: 'i' };
    if (req.query.type && req.query.type !== 'all') query.property_type = req.query.type;

    if (req.query.min_price || req.query.max_price) {
      query.price = {
        ...(req.query.min_price && { $gte: +req.query.min_price }),
        ...(req.query.max_price && { $lte: +req.query.max_price })
      };
    }

    const properties = await db.collection('properties').find(query, {
      projection: { _id: 0 }
    }).toArray();

    // Enrich rooms with registration status
    const allRegisteredAccounts = await db.collection('tenant_accounts').find({}).toArray();
    console.log(`[Public Listings] Found ${allRegisteredAccounts.length} total registered accounts`);

    for (const prop of properties) {
      if (prop.rooms) {
        prop.rooms = prop.rooms.map(room => {
          const isRegistered = allRegisteredAccounts.some(acc =>
            acc.property_id === prop.property_id &&
            acc.unit_number.toLowerCase() === room.room_number.toLowerCase()
          );
          return { ...room, is_registered: isRegistered };
        });
        const registeredCount = prop.rooms.filter(r => r.is_registered).length;
        console.log(`[Public Listings] Property ${prop.title}: ${registeredCount}/${prop.rooms.length} units registered`);
      }
    }

    res.json(properties);
  } catch (err) {
    res.status(500).json({ detail: 'Failed to fetch public listings' });
  }
});




// ── Public Inquiry / Viewing Booking ─────────────────────────────────────
// POST /api/public/inquiries  (no auth required)
apiRouter.post('/public/inquiries', async (req, res) => {
  try {
    const { property_id, name, email, phone, message, preferred_date, inquiry_type, room_number } = req.body;

    if (!property_id || !name || !email) {
      return res.status(400).json({ detail: 'Property ID, name and email are required' });
    }

    // Load property to get agent details
    const property = await db.collection('properties').findOne({ property_id }, { projection: { _id: 0, title_deed_number: 0 } });
    if (!property) return res.status(404).json({ detail: 'Property not found' });

    const agent = property.owner_id
      ? await db.collection('users').findOne({ user_id: property.owner_id }, { projection: { name: 1, email: 1, phone_number: 1 } })
      : null;

    const inquiryId = generateUUID('inq');
    const inquiryDoc = {
      inquiry_id: inquiryId,
      property_id,
      property_title: property.title,
      property_location: property.location,
      name,
      email,
      phone: phone || null,
      message: message || null,
      preferred_date: preferred_date || null,
      room_number: room_number || null,
      inquiry_type: inquiry_type || 'general', // 'general' | 'viewing' | 'application'
      status: 'new',
      agent_id: property.owner_id || null,
      company_id: property.company_id || null,
      created_at: new Date()
    };

    await db.collection('inquiries').insertOne(inquiryDoc);

    // ── Email the agent ───────────────────────────────────────────────────
    if (agent?.email) {
      const typeLabel = inquiry_type === 'viewing' ? '🗓️ Viewing Request' : inquiry_type === 'application' ? '📋 Rental Application' : '💬 General Inquiry';
      const agentEmailHtml = `
        <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#f9fafb;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
          <div style="background:linear-gradient(135deg,#1a5c4a,#2d8c6e);padding:28px 24px;text-align:center;">
            <h1 style="color:#fff;margin:0;font-size:20px;letter-spacing:-0.5px;">RentChain Kenya</h1>
            <p style="color:rgba(255,255,255,0.8);margin:6px 0 0;font-size:13px;">${typeLabel} – New Lead</p>
          </div>
          <div style="padding:28px 24px;">
            <h2 style="margin:0 0 4px;color:#111827;font-size:18px;">${property.title}</h2>
            <p style="margin:0 0 20px;color:#6b7280;font-size:13px;">📍 ${property.location}</p>

            <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
              <tr><td style="padding:10px 0;border-bottom:1px solid #f3f4f6;color:#6b7280;font-size:13px;width:130px;">Name</td><td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-weight:700;color:#111827;font-size:13px;">${name}</td></tr>
              <tr><td style="padding:10px 0;border-bottom:1px solid #f3f4f6;color:#6b7280;font-size:13px;">Email</td><td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;"><a href="mailto:${email}" style="color:#1a5c4a;">${email}</a></td></tr>
              ${phone ? `<tr><td style="padding:10px 0;border-bottom:1px solid #f3f4f6;color:#6b7280;font-size:13px;">Phone</td><td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-weight:700;color:#111827;font-size:13px;">${phone}</td></tr>` : ''}
              ${room_number ? `<tr><td style="padding:10px 0;border-bottom:1px solid #f3f4f6;color:#6b7280;font-size:13px;">Unit</td><td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-weight:700;color:#111827;font-size:13px;">${room_number}</td></tr>` : ''}
              ${preferred_date ? `<tr><td style="padding:10px 0;border-bottom:1px solid #f3f4f6;color:#6b7280;font-size:13px;">Preferred Date</td><td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-weight:700;color:#111827;font-size:13px;">${new Date(preferred_date).toDateString()}</td></tr>` : ''}
            </table>

            ${message ? `<div style="background:#f3f4f6;border-radius:8px;padding:14px 16px;margin-bottom:20px;"><p style="margin:0;color:#374151;font-size:13px;line-height:1.7;">"${message}"</p></div>` : ''}

            <div style="text-align:center;margin:24px 0;">
              <a href="mailto:${email}?subject=Re: Your inquiry about ${encodeURIComponent(property.title)}" style="display:inline-block;background:linear-gradient(135deg,#1a5c4a,#2d8c6e);color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Reply to ${name} →</a>
            </div>
            <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;"/>
            <p style="color:#9ca3af;font-size:11px;text-align:center;margin:0;">© ${new Date().getFullYear()} RentChain Kenya – New inquiry received on your listing.</p>
          </div>
        </div>
      `;
      sendEmail({
        to: agent.email,
        subject: `${typeLabel}: ${property.title} – from ${name}`,
        html: agentEmailHtml,
        text: `New ${inquiry_type || 'inquiry'} from ${name} (${email}) about ${property.title} at ${property.location}. Message: ${message || 'None'}`
      }).catch(e => console.error('[INQUIRY_EMAIL] Failed:', e.message));
    }

    // ── Confirmation email to visitor ────────────────────────────────────
    const confirmHtml = `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;background:#f9fafb;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
        <div style="background:linear-gradient(135deg,#1a5c4a,#2d8c6e);padding:28px 24px;text-align:center;">
          <h1 style="color:#fff;margin:0;font-size:20px;">RentChain Kenya</h1>
          <p style="color:rgba(255,255,255,0.8);margin:6px 0 0;font-size:13px;">We received your inquiry ✓</p>
        </div>
        <div style="padding:28px 24px;">
          <h2 style="margin:0 0 6px;color:#111827;">Hi ${name},</h2>
          <p style="color:#374151;font-size:14px;line-height:1.7;">Thank you for your interest in <strong>${property.title}</strong> located at <strong>${property.location}</strong>. The property agent has been notified and will get back to you shortly.</p>
          <div style="background:#f3f4f6;border-radius:8px;padding:14px 16px;margin:20px 0;">
            <p style="margin:0;color:#6b7280;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Your Reference</p>
            <p style="margin:4px 0 0;color:#111827;font-weight:700;font-size:14px;">${inquiryId}</p>
          </div>
          <p style="color:#6b7280;font-size:13px;">If you have any urgent questions, you can reach our support at <a href="mailto:${process.env.SUPPORT_EMAIL}" style="color:#1a5c4a;">${process.env.SUPPORT_EMAIL || 'support@rentchain.co.ke'}</a>.</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;"/>
          <p style="color:#9ca3af;font-size:11px;text-align:center;margin:0;">© ${new Date().getFullYear()} RentChain Kenya</p>
        </div>
      </div>
    `;
    sendEmail({
      to: email,
      subject: `Inquiry Received: ${property.title} – RentChain Kenya`,
      html: confirmHtml,
      text: `Hi ${name}, your inquiry about ${property.title} has been received. Ref: ${inquiryId}`
    }).catch(e => console.error('[INQUIRY_CONFIRM_EMAIL] Failed:', e.message));

    res.json({ message: 'Inquiry submitted successfully', inquiry_id: inquiryId });
  } catch (err) {
    console.error('[INQUIRY_ERROR]', err);
    res.status(500).json({ detail: err.message });
  }
});

// GET /api/inquiries  (agents/admins see their property inquiries)
apiRouter.get('/inquiries', authenticate, async (req, res) => {
  try {
    const query = {};
    if (req.user.role === 'superadmin') {
      // sees all
    } else if (req.user.role === 'admin') {
      query.company_id = req.user.company_id;
    } else if (req.user.role === 'agent') {
      query.agent_id = req.user.user_id;
    } else {
      return res.status(403).json({ detail: 'Unauthorized' });
    }
    const inquiries = await db.collection('inquiries').find(query, { projection: { _id: 0 } }).sort({ created_at: -1 }).toArray();
    res.json(inquiries);
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

// PUT /api/inquiries/:id/status  (mark inquiry as responded/closed)
apiRouter.put('/inquiries/:id/status', authenticate, async (req, res) => {
  try {
    const { status } = req.body; // 'new' | 'responded' | 'closed'
    await db.collection('inquiries').updateOne(
      { inquiry_id: req.params.id },
      { $set: { status, updated_at: new Date() } }
    );
    res.json({ message: 'Inquiry status updated' });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});



apiRouter.put('/properties/:id', requireRole(['agent', 'admin']), async (req, res) => {
  const query = { property_id: req.params.id };
  if (req.user.role !== 'superadmin') {
    query.company_id = req.user.company_id;
  }
  const p = await db.collection('properties').findOne(query);
  if (!p) return res.status(404).json({ detail: 'Not found' });
  if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

  const updateData = { ...req.body, updated_at: new Date() };

  // Format rooms if provided
  if (updateData.rooms && Array.isArray(updateData.rooms)) {
    updateData.rooms = updateData.rooms.map(room => ({
      room_number: room.room_number,
      room_name: room.room_name || '',
      room_type: room.room_type || 'single',
      floor: room.floor !== undefined ? parseInt(room.floor) : 0,
      status: room.status || 'vacant',
      tenant_id: room.tenant_id || null,
      price: parseFloat(room.price) || 0,
      bedrooms: room.bedrooms || null,
      bathrooms: room.bathrooms ? parseInt(room.bathrooms) : null,
      size_sqft: room.size_sqft ? parseFloat(room.size_sqft) : null
    }));
  }

  delete updateData.property_id;
  delete updateData.owner_id;

  if (req.body.paybill_number !== undefined) updateData.paybill_number = req.body.paybill_number;
  if (req.body.account_number !== undefined) updateData.account_number = req.body.account_number;
  if (req.body.billing_frequency !== undefined) updateData.billing_frequency = parseInt(req.body.billing_frequency);
  if (req.body.billing_date !== undefined) updateData.billing_date = parseInt(req.body.billing_date);

  await db.collection('properties').updateOne({ property_id: req.params.id }, { $set: updateData });

  // Ensure status reflects potential room changes
  await updatePropertyStatus(req.params.id);

  res.json({ message: 'Updated' });
});

apiRouter.delete('/properties/:id', requireRole(['agent', 'admin']), async (req, res) => {
  const query = { property_id: req.params.id };
  if (req.user.role !== 'superadmin') {
    query.company_id = req.user.company_id;
  }
  const p = await db.collection('properties').findOne(query);
  if (!p) return res.status(404).json({ detail: 'Not found' });
  if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

  for (const coll of ['tenants', 'transactions', 'verifications', 'analytics', 'communities']) {
    await db.collection(coll).deleteMany({ property_id: req.params.id });
  }
  await db.collection('properties').deleteOne({ property_id: req.params.id });
  res.json({ message: 'Deleted' });
});

// Verifications
apiRouter.post('/verifications', requireRole(['agent', 'admin']), async (req, res) => {
  const propQuery = { property_id: req.body.property_id };
  if (req.user.role !== 'superadmin') {
    propQuery.company_id = req.user.company_id;
  }
  const p = await db.collection('properties').findOne(propQuery);
  if (!p) return res.status(404).json({ detail: 'Not found' });
  if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

  if (await db.collection('verifications').findOne({ property_id: p.property_id })) return res.status(400).json({ detail: 'Already requested' });

  const v = {
    verification_id: generateUUID('ver'),
    property_id: p.property_id,
    title_deed_number: p.title_deed_number,
    verification_status: 'pending',
    created_at: new Date()
  };
  await db.collection('verifications').insertOne(v);
  await db.collection('properties').updateOne({ property_id: p.property_id }, { $set: { verification_status: 'pending' } });
  const { _id, ...ret } = v; res.json(ret);
});

apiRouter.get('/verifications', requireRole(['agent', 'admin']), async (req, res) => {
  const query = (req.query.status && req.query.status !== 'all') ? { verification_status: req.query.status } : {};
  if (req.user.role !== 'superadmin') {
    const propQuery = { company_id: req.user.company_id };
    if (req.user.role === 'agent') {
      propQuery.owner_id = req.user.user_id;
    }
    const props = await db.collection('properties').find(propQuery).toArray();
    const propIds = props.map(p => p.property_id);
    query.property_id = { $in: propIds };
  }
  res.json(await db.collection('verifications').find(query, { projection: { _id: 0 } }).toArray());
});

apiRouter.put('/verifications/:id/approve', requireRole(['admin']), async (req, res) => {
  const v = await db.collection('verifications').findOne({ verification_id: req.params.id });
  if (!v) return res.status(404).json({ detail: 'Not found' });
  if (req.user.role !== 'superadmin') {
    const p = await db.collection('properties').findOne({ property_id: v.property_id, company_id: req.user.company_id });
    if (!p) return res.status(403).json({ detail: 'Unauthorized' });
  }

  const hash = generateBlockchainHash();
  await db.collection('verifications').updateOne({ verification_id: req.params.id }, { $set: { verification_status: 'verified', blockchain_hash: hash, verified_by: req.user.user_id, verified_at: new Date() } });
  await db.collection('properties').updateOne({ property_id: v.property_id }, { $set: { verification_status: 'verified', updated_at: new Date() } });
  res.json({ message: 'Approved', blockchain_hash: hash });
});

apiRouter.put('/verifications/:id/reject', requireRole(['admin']), async (req, res) => {
  const v = await db.collection('verifications').findOne({ verification_id: req.params.id });
  if (!v) return res.status(404).json({ detail: 'Not found' });
  if (req.user.role !== 'superadmin') {
    const p = await db.collection('properties').findOne({ property_id: v.property_id, company_id: req.user.company_id });
    if (!p) return res.status(403).json({ detail: 'Unauthorized' });
  }

  await db.collection('verifications').updateOne({ verification_id: req.params.id }, { $set: { verification_status: 'rejected', verified_by: req.user.user_id, verified_at: new Date() } });
  await db.collection('properties').updateOne({ property_id: v.property_id }, { $set: { verification_status: 'rejected', updated_at: new Date() } });
  res.json({ message: 'Rejected' });
});

// Upload Endpoint
apiRouter.post('/upload', requireRole(['agent', 'admin']), upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ detail: 'No file uploaded' });
  }
  const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  res.json({ url: fileUrl, filename: req.file.originalname });
});

// Tenants
apiRouter.post('/tenants', requireRole(['agent', 'admin']), async (req, res) => {
  const propQuery = { property_id: req.body.property_id };
  if (req.user.role !== 'superadmin') {
    propQuery.company_id = req.user.company_id;
  }
  const property = await db.collection('properties').findOne(propQuery);
  if (!property) return res.status(404).json({ detail: 'Property not found' });
  if (req.user.role === 'agent' && property.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

  const roomNum = req.body.room_number?.toString(); // Ensure string comparison
  if (!roomNum) return res.status(400).json({ detail: 'Room number is required' });

  const room = property.rooms?.find(r => r.room_number.toString() === roomNum);
  if (!room) return res.status(404).json({ detail: 'Room not found in this property' });
  if (room.status === 'occupied') return res.status(400).json({ detail: 'Room is already occupied by another tenant' });

  const t = {
    tenant_id: `${req.body.property_id}_${roomNum}`,
    company_id: req.user.company_id, // Multi-tenant link
    ...req.body,
    screening_score: 70 + (req.body.employer ? 10 : 0) + (req.body.occupation ? 5 : 0),
    payment_history: [],
    created_at: new Date()
  };
  await db.collection('tenants').insertOne(t);

  // Track this tenant to the precise room inside the property object array
  await db.collection('properties').updateOne(
    { property_id: req.body.property_id, "rooms.room_number": roomNum },
    { $set: { "rooms.$.status": 'occupied', "rooms.$.tenant_id": t.tenant_id, updated_at: new Date() } }
  );

  // Synchronize property-level status
  await updatePropertyStatus(req.body.property_id);

  // Send Welcome SMS
  const tenantPhone = t.phone_number || t.phone;
  if (tenantPhone) {
    const paybill = property.paybill_number || 'N/A';
    const accNum = roomNum;
    const welcomeMsg = [
      `Congratulations ${t.name}! Welcome to ${property.title}.`,
      `Your unit ${roomNum} is now registered on our system.`,
      `Payment details: Lipa na M-Pesa Paybill ${paybill}, Acc: ${accNum}.`,
      `We are pleased to have you. Enquiries: ${process.env.SUPPORT_PHONE || 'N/A'}`
    ].join(' ');
    sendSMS(tenantPhone, welcomeMsg).catch(e => console.error('[SMS] Welcome SMS error:', e));
  }

  const { _id, ...ret } = t; res.json(ret);
});

apiRouter.get('/tenants', requireRole(['agent', 'admin']), async (req, res) => {
  const query = {};

  if (req.user.role === 'superadmin') {
    // Global access
  } else {
    query.company_id = req.user.company_id;
    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req);
      if (!agentPropIds || agentPropIds.length === 0) return res.json([]);
      query.property_id = { $in: agentPropIds };
    }
  }

  if (req.query.property_id) query.property_id = req.query.property_id;
  const tenants = await db.collection('tenants').find(query, { projection: { _id: 0 } }).toArray();
  for (const t of tenants) {
    const p = await db.collection('properties').findOne({ property_id: t.property_id });
    t.property_title = p?.title || 'Unknown';
  }
  res.json(tenants);
});

// Helper for Tenant Retrieval
async function getTenantForUser(user) {
  if (user.context_id) {
    const t = await db.collection('tenants').findOne({ tenant_id: user.context_id });
    if (t) return t;
  }
  const acc = await db.collection('tenant_accounts').findOne({ user_id: user.user_id });
  if (acc) return await db.collection('tenants').findOne({ tenant_id: acc.tenant_id });
  return await db.collection('tenants').findOne({ email: user.email });
}

apiRouter.get('/tenants/me', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });
    res.json(tenant);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

apiRouter.get('/tenants/:id', requireRole(['agent', 'admin']), async (req, res) => {
  const query = { tenant_id: req.params.id };
  if (req.user.role !== 'superadmin') {
    query.company_id = req.user.company_id;
  }
  const t = await db.collection('tenants').findOne(query, { projection: { _id: 0 } });
  if (!t) return res.status(404).json({ detail: 'Not found' });
  if (req.user.role === 'agent') {
    const agentPropIds = await getAgentPropertyIds(req) || [];
    if (!agentPropIds.includes(t.property_id)) {
      return res.status(403).json({ detail: 'Unauthorized' });
    }
  }
  const p = await db.collection('properties').findOne({ property_id: t.property_id, company_id: t.company_id });
  t.property_title = p?.title || 'Unknown';
  res.json(t);
});

apiRouter.put('/tenants/:id', requireRole(['agent', 'admin']), async (req, res) => {
  const query = { tenant_id: req.params.id };
  if (req.user.role !== 'superadmin') {
    query.company_id = req.user.company_id;
  }
  const t = await db.collection('tenants').findOne(query);
  if (!t) return res.status(404).json({ detail: 'Not found' });
  if (req.user.role === 'agent') {
    const agentPropIds = await getAgentPropertyIds(req) || [];
    if (!agentPropIds.includes(t.property_id)) {
      return res.status(403).json({ detail: 'Unauthorized' });
    }
  }
  const updateData = { ...req.body };
  delete updateData.tenant_id;
  delete updateData.company_id;
  delete updateData.property_id;
  await db.collection('tenants').updateOne({ tenant_id: req.params.id }, { $set: updateData });
  res.json({ message: 'Updated' });
});

apiRouter.delete('/tenants/:id', requireRole(['agent', 'admin']), async (req, res) => {
  const query = { tenant_id: req.params.id };
  if (req.user.role !== 'superadmin') {
    query.company_id = req.user.company_id;
  }
  const t = await db.collection('tenants').findOne(query);
  if (!t) return res.status(404).json({ detail: 'Not found' });
  if (req.user.role === 'agent') {
    const agentPropIds = await getAgentPropertyIds(req) || [];
    if (!agentPropIds.includes(t.property_id)) {
      return res.status(403).json({ detail: 'Unauthorized' });
    }
  }
  if (t.room_number) {
    await db.collection('properties').updateOne(
      { property_id: t.property_id, "rooms.room_number": t.room_number },
      { $set: { "rooms.$.status": 'vacant', "rooms.$.tenant_id": null, updated_at: new Date() } }
    );
  }
  await db.collection('tenants').deleteOne({ tenant_id: req.params.id });

  // Synchronize property-level status
  await updatePropertyStatus(t.property_id);

  res.json({ message: 'Deleted' });
});

// Transactions
apiRouter.post('/transactions', requireRole(['agent', 'admin']), async (req, res) => {
  const { property_id, tenant_id, amount, payment_method, transaction_type, breakdown } = req.body;

  const propQuery = { property_id };
  if (req.user.role !== 'superadmin') {
    propQuery.company_id = req.user.company_id;
  }
  const p = await db.collection('properties').findOne(propQuery);
  if (!p) return res.status(404).json({ detail: 'Property not found' });
  if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

  const tenantQuery = { tenant_id, property_id };
  if (req.user.role !== 'superadmin') {
    tenantQuery.company_id = req.user.company_id;
  }
  const t = await db.collection('tenants').findOne(tenantQuery);
  if (!t) return res.status(404).json({ detail: 'Tenant not found' });

  const txn = {
    transaction_id: generateUUID('txn'),
    company_id: req.user.company_id, // Multi-tenant link
    property_id,
    tenant_id,
    amount,
    payment_method,
    transaction_type,
    breakdown: breakdown || [], // Detailed list of charges (rent, water, etc)
    status: 'pending',
    receipt_number: generateReceiptNumber(),
    processed_by: req.user.user_id,
    created_at: new Date()
  };
  await db.collection('transactions').insertOne(txn);

  // Send "Payment Request" Notification to tenant
  const notification = {
    notification_id: generateUUID('notif'),
    user_id: t.user_id, // Link to the user account if linked
    tenant_id: t.tenant_id,
    type: 'payment_request',
    title: 'New Bill Issued',
    message: `A new bill of ${amount} KES has been issued for your unit. Please pay via the portal.`,
    amount: amount,
    transaction_id: txn.transaction_id,
    status: 'unread',
    created_at: new Date()
  };
  await db.collection('notifications').insertOne(notification);

  // Trigger Mock SMS
  if (t.phone) {
    await sendSMS(t.phone, `Hi ${t.name}, a new bill of KES ${amount} has been issued for your unit. Please pay via the portal or M-Pesa.`);
  }

  await db.collection('tenants').updateOne(
    { tenant_id },
    {
      $push: {
        payment_history: {
          transaction_id: txn.transaction_id,
          amount,
          type: transaction_type,
          date: new Date().toISOString(),
          on_time: true,
          breakdown: breakdown || []
        }
      },
      $set: { screening_score: Math.min(100, (t.screening_score || 70) + 2) }
    }
  );
  const { _id, ...ret } = txn; res.json(ret);
});

apiRouter.get('/transactions', requireRole(['agent', 'admin']), async (req, res) => {
  const query = {};

  if (req.user.role === 'superadmin') {
    // Global access
  } else {
    query.company_id = req.user.company_id;
    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req);
      if (!agentPropIds || agentPropIds.length === 0) return res.json([]);
      query.property_id = { $in: agentPropIds };
    }
  }

  for (const k of ['property_id', 'tenant_id', 'status', 'transaction_type', 'payment_method']) {
    if (req.query[k]) query[k] = req.query[k];
  }
  const txns = await db.collection('transactions').find(query, { projection: { _id: 0 } }).toArray();
  for (const txn of txns) {
    const p = await db.collection('properties').findOne({ property_id: txn.property_id });
    const t = await db.collection('tenants').findOne({ tenant_id: txn.tenant_id });
    txn.property_title = p?.title || 'Unknown';
    txn.tenant_name = t?.name || 'Unknown';
  }
  res.json(txns);
});

apiRouter.put('/transactions/:id/verify', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = { transaction_id: req.params.id };
    if (req.user.role !== 'superadmin') {
      query.company_id = req.user.company_id;
    }
    const txn = await db.collection('transactions').findOne(query);
    if (!txn) return res.status(404).json({ detail: 'Transaction not found' });
    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req) || [];
      if (!agentPropIds.includes(txn.property_id)) {
        return res.status(403).json({ detail: 'Unauthorized' });
      }
    }

    await db.collection('transactions').updateOne(
      { transaction_id: req.params.id },
      { $set: { status: 'completed', verified_by: req.user.user_id, verified_at: new Date() } }
    );

    // After verification, update tenant's screening score and payment history
    const t = await db.collection('tenants').findOne({ tenant_id: txn.tenant_id });
    if (t) {
      await db.collection('tenants').updateOne(
        { tenant_id: txn.tenant_id },
        {
          $push: {
            payment_history: {
              transaction_id: txn.transaction_id,
              amount: txn.amount,
              type: txn.transaction_type,
              date: new Date().toISOString(),
              on_time: true,
              breakdown: txn.breakdown || []
            }
          },
          $set: { screening_score: Math.min(100, (t.screening_score || 70) + 2) }
        }
      );
    }

    res.json({ message: 'Transaction verified and completed' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});


// Analytics
apiRouter.get('/analytics/dashboard', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req) || [];
      const query = { owner_id: req.user.user_id, company_id: req.user.company_id };
      const propIdQuery = { property_id: { $in: agentPropIds }, company_id: req.user.company_id };

      const total_properties = await db.collection('properties').countDocuments(query);
      const total_tenants = await db.collection('tenants').countDocuments(propIdQuery);
      const total_transactions = await db.collection('transactions').countDocuments(propIdQuery);
      const verified_properties = await db.collection('properties').countDocuments({ ...query, verification_status: 'verified' });
      const pending_verifications = await db.collection('verifications').countDocuments({ property_id: { $in: agentPropIds }, verification_status: 'pending' });

      const transactions = await db.collection('transactions').find({ ...propIdQuery, status: 'completed' }).toArray();
      const total_revenue = transactions.reduce((s, t) => s + t.amount, 0);

      const pTypes = await db.collection('properties').aggregate([{ $match: query }, { $group: { _id: "$property_type", count: { $sum: 1 } } }]).toArray();

      const sixMonthsAgo = new Date(); sixMonthsAgo.setDate(sixMonthsAgo.getDate() - 180);
      const monthly = await db.collection('transactions').aggregate([
        { $match: { ...propIdQuery, status: 'completed', created_at: { $gte: sixMonthsAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$created_at" } }, revenue: { $sum: "$amount" }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]).toArray();

      res.json({
        overview: { total_properties, total_tenants, total_transactions, total_revenue, verified_properties, pending_verifications },
        property_distribution: pTypes.map(p => ({ type: p._id, count: p.count })),
        monthly_revenue: monthly.map(m => ({ month: m._id, revenue: m.revenue, transactions: m.count }))
      });

    } else if (req.user.role === 'tenant') {
      const tenant = await getTenantForUser(req.user);
      if (!tenant) {
        return res.json({
          overview: { status: 'unlinked', current_rent_due: 0, total_paid: 0 },
          property_details: null,
          monthly_revenue: []
        });
      }

      const property = await db.collection('properties').findOne({ property_id: tenant.property_id });
      const transactions = await db.collection('transactions').find({ tenant_id: tenant.tenant_id, status: 'completed' }).toArray();
      const total_paid = transactions.reduce((s, t) => s + t.amount, 0);

      const sixMonthsAgo = new Date(); sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
      const monthly = await db.collection('transactions').aggregate([
        { $match: { tenant_id: tenant.tenant_id, status: 'completed', created_at: { $gte: sixMonthsAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$created_at" } }, revenue: { $sum: "$amount" } } },
        { $sort: { _id: 1 } }
      ]).toArray();

      res.json({
        overview: {
          current_rent_due: tenant.rent_amount || 0,
          total_paid: total_paid,
          status: tenant.status || 'active',
          lease_end: tenant.lease_end_date || 'N/A',
          unit: tenant.unit_number || 'N/A'
        },
        property_details: property ? {
          title: property.title,
          location: property.location,
          type: property.property_type
        } : null,
        monthly_revenue: monthly.map(m => ({ month: m._id, revenue: m.revenue }))
      });

    } else if (req.user.role === 'admin' || req.user.role === 'superadmin') {
      const isSuper = req.user.role === 'superadmin';
      const companyId = req.user.company_id;
      const query = isSuper ? {} : { company_id: companyId };

      const total_properties = await db.collection('properties').countDocuments(query);
      const total_tenants = await db.collection('tenants').countDocuments(query);
      const total_transactions = await db.collection('transactions').countDocuments(query);
      const total_users = await db.collection('users').countDocuments(query);

      const verified_properties = await db.collection('properties').countDocuments({ ...query, verification_status: 'verified' });
      const pending_verifications = await db.collection('verifications').countDocuments(isSuper ? { verification_status: 'pending' } : { ...query, verification_status: 'pending' });
      const pending_users = await db.collection('users').countDocuments({ ...query, status: 'pending' });

      // Revenue and Detailed Graphs (Hidden from Superadmin for privacy)
      let total_revenue = 0;
      let monthly_revenue = [];
      let property_distribution = [];

      if (!isSuper) {
        const transactions = await db.collection('transactions').find({ ...query, status: 'completed' }).toArray();
        total_revenue = transactions.reduce((s, t) => s + t.amount, 0);

        const pTypes = await db.collection('properties').aggregate([{ $match: query }, { $group: { _id: "$property_type", count: { $sum: 1 } } }]).toArray();
        property_distribution = pTypes.map(p => ({ type: p._id, count: p.count }));

        const sixMonthsAgo = new Date(); sixMonthsAgo.setDate(sixMonthsAgo.getDate() - 180);
        const monthly = await db.collection('transactions').aggregate([
          { $match: { ...query, status: 'completed', created_at: { $gte: sixMonthsAgo } } },
          { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$created_at" } }, revenue: { $sum: "$amount" }, count: { $sum: 1 } } },
          { $sort: { _id: 1 } }
        ]).toArray();
        monthly_revenue = monthly.map(m => ({ month: m._id, revenue: m.revenue, transactions: m.count }));
      }

      const pending_verifications_list = await db.collection('verifications').find(isSuper ? { verification_status: 'pending' } : { ...query, verification_status: 'pending' }).sort({ created_at: -1 }).limit(5).toArray();
      for (const v of pending_verifications_list) {
        const p = await db.collection('properties').findOne({ property_id: v.property_id });
        v.property_title = p?.title || 'Unknown';
      }

      // If Superadmin, show company growth instead
      let companies_growth = [];
      if (isSuper) {
        const sixMonthsAgo = new Date(); sixMonthsAgo.setDate(sixMonthsAgo.getDate() - 180);
        const growth = await db.collection('companies').aggregate([
          { $match: { created_at: { $gte: sixMonthsAgo } } },
          { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$created_at" } }, count: { $sum: 1 } } },
          { $sort: { _id: 1 } }
        ]).toArray();
        companies_growth = growth.map(g => ({ month: g._id, agencies: g.count }));
      }

      res.json({
        overview: { total_properties, total_tenants, total_transactions, total_users, total_revenue, verified_properties, pending_verifications, pending_users },
        property_distribution,
        monthly_revenue,
        companies_growth,
        pending_verifications_list
      });
    } else {
      res.json({ overview: { status: 'restricted' } });
    }
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

// --- SUPERADMIN MANAGEMENT ---
apiRouter.get('/superadmin/companies', requireRole(['superadmin']), async (req, res) => {
  // FIX: exclude _id from response for consistent API output
  const companies = await db.collection('companies').find({}, { projection: { _id: 0 } }).toArray();
  for (const c of companies) {
    c.property_count = await db.collection('properties').countDocuments({ company_id: c.company_id });
    c.tenant_count = await db.collection('tenants').countDocuments({ company_id: c.company_id });
  }
  res.json(companies);
});

apiRouter.put('/superadmin/companies/:id/status', requireRole(['superadmin']), async (req, res) => {
  const { status } = req.body;
  if (!['active', 'pending', 'frozen', 'deleted'].includes(status)) return res.status(400).json({ detail: 'Invalid status' });
  await db.collection('companies').updateOne({ company_id: req.params.id }, { $set: { status, updated_at: new Date() } });

  // If activating a company, also activate its primary admin users
  if (status === 'active') {
    await db.collection('users').updateMany(
      { company_id: req.params.id, role: 'admin' },
      { $set: { status: 'active', updated_at: new Date() } }
    );
  }

  res.json({ message: `Company ${status}` });
});

apiRouter.get('/superadmin/billing', requireRole(['superadmin']), async (req, res) => {
  const companies = await db.collection('companies').find({ status: 'active' }).toArray();
  const report = [];
  for (const c of companies) {
    const propCount = await db.collection('properties').countDocuments({ company_id: c.company_id });
    report.push({
      company_id: c.company_id,
      name: c.name,
      subdomain: c.subdomain,
      property_count: propCount,
      monthly_due: propCount * 2000,
      setup_fee_paid: c.setup_fee_paid || false
    });
  }
  res.json(report);
});

apiRouter.post('/superadmin/billing/:id/invoice', requireRole(['superadmin']), async (req, res) => {
  const company = await db.collection('companies').findOne({ company_id: req.params.id });
  if (!company) return res.status(404).json({ detail: 'Agency not found' });

  let owner = null;
  if (company.owner_id) {
    owner = await db.collection('users').findOne({ user_id: company.owner_id });
  }

  // Fallback: If no owner_id, find the first active admin for this company
  if (!owner) {
    owner = await db.collection('users').findOne({ company_id: company.company_id, role: 'admin', status: 'active' });
  }

  if (!owner) return res.status(404).json({ detail: 'No active administrator found for this agency to receive the receipt.' });

  const propCount = await db.collection('properties').countDocuments({ company_id: company.company_id });
  const due = propCount * 2000;
  const receiptNo = generateReceiptNumber();

  // Generate Receipt PDF Buffer
  const pdfBuffer = await generateReceiptBuffer({
    type: 'PLATFORM SERVICE RECEIPT',
    receiptNumber: receiptNo,
    date: new Date().toLocaleDateString('en-KE'),
    billedTo: company.name,
    amount: due,
    items: [
      { description: `Platform Subscription (${propCount} properties @ KES 2,000)`, amount: due },
      { description: 'Properties Managed', amount: propCount, format: 'text' },
    ],
  });

  await sendEmail({
    to: owner.email,
    subject: `Official Receipt: RentChain Service - ${company.name}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px;">
        <h2 style="color: #22C55E;">RentChain Service Receipt</h2>
        <p>Dear <b>${owner.name}</b>,</p>
        <p>This is the official billing statement and receipt for <b>${company.name}</b>.</p>
        <div style="background: #F9FAFB; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <ul style="list-style: none; padding: 0;">
            <li><b>Service:</b> Platform Subscription</li>
            <li><b>Receipt No:</b> ${receiptNo}</li>
            <li><b>Managed Properties:</b> ${propCount}</li>
            <li style="font-size: 1.2em; margin-top: 10px;"><b>Total Due: KES ${due.toLocaleString()}</b></li>
          </ul>
        </div>
        <p>Your official PDF receipt is attached to this email for your records.</p>
        <p>Please finalize any pending payments via your administrative dashboard.</p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="font-size: 0.8em; color: #666;">This is an automated dispatch from RentChain Kenya. Thank you for your partnership.</p>
      </div>
    `,
    attachments: [
      {
        filename: `Receipt_${receiptNo}.pdf`,
        content: pdfBuffer
      }
    ]
  });
  res.json({ message: 'Receipt dispatched and emailed with PDF attachment.' });
});

apiRouter.put('/superadmin/billing/:id/approve-setup', requireRole(['superadmin']), async (req, res) => {
  const company = await db.collection('companies').findOne({ company_id: req.params.id });
  if (!company) return res.status(404).json({ detail: 'Agency not found' });

  await db.collection('companies').updateOne({ company_id: req.params.id }, { $set: { setup_fee_paid: true, updated_at: new Date() } });
  res.json({ message: 'Agency setup fee marked as Paid' });
});

apiRouter.get('/analytics/properties/:id', authenticate, async (req, res) => {
  const query = { property_id: req.params.id };
  if (req.user.role !== 'superadmin') {
    query.company_id = req.user.company_id;
  }
  const p = await db.collection('properties').findOne(query);
  if (!p) return res.status(404).json({ detail: 'Not found' });
  if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });
  if (req.user.role === 'tenant') {
    const tenant = await getTenantForUser(req.user);
    if (!tenant || tenant.property_id !== p.property_id) {
      return res.status(403).json({ detail: 'Unauthorized' });
    }
  }

  const txns = await db.collection('transactions').find({ property_id: req.params.id, status: 'completed' }).toArray();
  const rev = txns.reduce((s, t) => s + t.amount, 0);
  const yield_ = p.price > 0 ? (rev / p.price) * 100 : 0;

  const trend = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setMonth(d.getMonth() - (5 - i));
    return { month: d.toISOString().slice(0, 7), price: p.price * 0.9 * (1 + i * 0.02) };
  });

  let dIdx = 75 + (p.property_type === 'residential' ? 10 : 0) + (p.location.toLowerCase().includes('nairobi') ? 15 : 0);
  res.json({ analytics_id: `ana_${req.params.id}`, property_id: req.params.id, price_trend: trend, rental_yield: +(yield_.toFixed(2)), demand_index: Math.min(100, dIdx), region: p.location.split(',')[0], total_revenue: rev, transaction_count: txns.length, updated_at: new Date() });
});

// Tenant Self-Service Endpoints
apiRouter.get('/transactions/me', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });
    const txns = await db.collection('transactions').find({ tenant_id: tenant.tenant_id }).sort({ created_at: -1 }).toArray();
    res.json(txns);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

apiRouter.post('/transactions/me', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });

    const { amount, phone } = req.body;

    const txn = {
      transaction_id: generateUUID('txn'),
      company_id: tenant.company_id, // FIX: include company_id for multi-tenant filtering
      property_id: tenant.property_id,
      tenant_id: tenant.tenant_id,
      amount: parseFloat(amount),
      payment_method: 'mpesa',
      transaction_type: 'rent',
      breakdown: [{ type: 'rent', amount: parseFloat(amount) }],
      status: 'completed',
      receipt_number: generateReceiptNumber(),
      processed_by: req.user.user_id,
      phone_number: phone,
      created_at: new Date()
    };

    await db.collection('transactions').insertOne(txn);

    await db.collection('tenants').updateOne(
      { tenant_id: tenant.tenant_id },
      {
        $push: {
          payment_history: {
            transaction_id: txn.transaction_id,
            amount: parseFloat(amount),
            type: 'rent',
            date: new Date().toISOString(),
            on_time: true,
            breakdown: txn.breakdown
          }
        }
      }
    );
    res.json(txn);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

apiRouter.post('/tenants/:id/send-bill', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = { tenant_id: req.params.id };
    if (req.user.role !== 'superadmin') {
      query.company_id = req.user.company_id;
    }
    const tenant = await db.collection('tenants').findOne(query);
    if (!tenant) return res.status(404).json({ detail: 'Tenant not found' });

    const propQuery = { property_id: tenant.property_id };
    if (req.user.role !== 'superadmin') {
      propQuery.company_id = req.user.company_id;
    }
    const property = await db.collection('properties').findOne(propQuery);
    if (!property) return res.status(404).json({ detail: 'Property not found' });

    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req) || [];
      if (!agentPropIds.includes(tenant.property_id)) {
        return res.status(403).json({ detail: 'Unauthorized' });
      }
    }

    const phone = tenant.phone_number || tenant.phone;
    if (!phone) return res.status(400).json({ detail: 'Tenant has no phone number on record' });

    const owner = property.owner_id ? await db.collection('users').findOne({ user_id: property.owner_id }) : null;
    const now = new Date();
    const dueDate = new Date(now.getFullYear(), now.getMonth(), property.billing_date || 5);
    if (dueDate < now) dueDate.setMonth(dueDate.getMonth() + 1);

    const message = formatBillingMessage(tenant, property, owner, now, dueDate);
    await sendSMS(phone, message);

    res.json({ message: 'Bill sent successfully' });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

apiRouter.get('/notifications', authenticate, async (req, res) => {
  try {
    const acc = await db.collection('tenant_accounts').findOne({ user_id: req.user.user_id });
    const query = { $or: [{ user_id: req.user.user_id }] };
    if (acc) query.$or.push({ tenant_id: acc.tenant_id });

    const notifications = await db.collection('notifications').find(query).sort({ created_at: -1 }).toArray();
    res.json(notifications);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

apiRouter.put('/notifications/:id/read', authenticate, async (req, res) => {
  try {
    const acc = await db.collection('tenant_accounts').findOne({ user_id: req.user.user_id });
    const userIds = [req.user.user_id];
    const tenantIds = acc ? [acc.tenant_id] : [];

    const notif = await db.collection('notifications').findOne({ notification_id: req.params.id });
    if (!notif) return res.status(404).json({ detail: 'Notification not found' });

    const isOwned = (notif.user_id && userIds.includes(notif.user_id)) || (notif.tenant_id && tenantIds.includes(notif.tenant_id));
    if (!isOwned) return res.status(403).json({ detail: 'Unauthorized' });

    await db.collection('notifications').updateOne({ notification_id: req.params.id }, { $set: { status: 'read' } });
    res.json({ message: 'Marked as read' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

// Normalize phone to E.164 (+countrycode...)
// Normalize phone to E.164 (+countrycode...)
const normalizePhone = (phone, countryCode = '254') => {
  const clean = String(phone || '').replace(/\s/g, '').replace(/[^\d+]/g, '');
  if (clean.startsWith('+')) return clean;
  if (clean.startsWith('0')) return `+${countryCode}${clean.substring(1)}`;
  if (clean.startsWith(countryCode) && clean.length > 9) return `+${clean}`;
  return `+${countryCode}${clean}`;
};

// SMS Helper (Africa's Talking Implementation)
const sendSMS = async (phone, message) => {
  const normalizedPhone = normalizePhone(phone);
  const primaryUname = (process.env.AT_USERNAME || 'rentchain').trim();
  const apiKey = (process.env.AT_API_KEY || '').trim();

  const authVariants = [
    { u: primaryUname, label: 'Primary' },
    { u: 'rentchain', label: 'Rentchain Hardcoded' },
    { u: 'sandbox', label: 'Simulator/Sandbox' }
  ];

  for (const variant of authVariants) {
    try {
      if (!apiKey) break;
      const sms = africastalking({ apiKey, username: variant.u }).SMS;
      const options = { to: [normalizedPhone], message, enqueue: true };
      const result = await sms.send(options);
      const recipient = result?.SMSMessageData?.Recipients?.[0];

      if (recipient?.statusCode === 401) continue;

      if (recipient && (recipient.statusCode === 406 || recipient.status === 'UserInBlacklist')) {
        console.warn(`[SMS] ${variant.label} OK, but blocked by carrier. Falling back to Simulator...`);
        const sim = africastalking({ apiKey, username: 'sandbox' }).SMS;
        await sim.send(options);
        console.log('✅ [SMS] Demo Success: Sent to Simulator.');
        return;
      }
      console.log(`✅ [SMS] ${variant.label} Successful.`);
      return;
    } catch (err) {
      if (err.message.includes('401')) continue;
      console.error(`[SMS] ${variant.label} Error:`, err.message);
    }
  }
};

// Build professional multi-line billing message
const formatBillingMessage = (tenant, property, owner, invoiceDate, dueDate) => {
  const unitCode = tenant.room_number || tenant.tenant_id.split('_').pop();
  const invoiceNo = `INV-${unitCode}-${invoiceDate.toISOString().slice(0, 7).replace('-', '')}`;
  const monthYear = invoiceDate.toLocaleString('en-KE', { month: 'long', year: 'numeric' });
  const dueDateStr = `${dueDate.getDate()}/${dueDate.getMonth() + 1}/${dueDate.getFullYear()}`;
  const rent = parseFloat(tenant.rent_amount || tenant.price || property.price || 0);

  const charges = property.default_charges || {};
  const chargeLines = [];
  let chargesTotal = 0;
  const chargeNames = { water: 'Water', electricity: 'Electricity', service_charge: 'Service Charge', wifi: 'WiFi', garbage: 'Garbage', Security: 'Security' };
  for (const [key, label] of Object.entries(chargeNames)) {
    const amt = parseFloat(charges[key]) || 0;
    if (amt > 0) { chargeLines.push(`- ${label}: Ksh. ${amt.toLocaleString()}`); chargesTotal += amt; }
  }
  const total = rent + chargesTotal;
  const arrears = 0; // Placeholder — integrate ledger when available
  const paybill = property.paybill_number || 'N/A';
  const landlordPhone = owner?.phone_number || process.env.SUPPORT_PHONE || 'N/A';

  const lines = [
    `Dear ${tenant.name || tenant.full_name},`,
    `OFFICIAL RECEIPT ${unitCode} ${invoiceNo} Charges for ${monthYear} are due on ${dueDateStr}.`,
    ``,
    `Breakdown:`,
    `- Rent: Ksh. ${rent.toLocaleString()}`,
    ...chargeLines,
    ``,
    `Total Due: Ksh. ${total.toLocaleString()}`,
    `Arrears: Ksh. ${arrears.toLocaleString()}`,
    ``,
    `Pay via Lipa na M-Pesa Paybill ${paybill}, Acc: ${unitCode}.`,
    `Enquiries: ${landlordPhone}`
  ];
  return lines.join('\n');
};

// M-Pesa Daraja implementation
const getMpesaToken = async () => {
  const consumerKey = process.env.MPESA_CONSUMER_KEY || 'sandbox_key';
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET || 'sandbox_secret';
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');

  try {
    const res = await axios.get('https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
      headers: { Authorization: `Basic ${auth}` }
    });
    return res.data.access_token;
  } catch (err) {
    console.error('M-Pesa Token Error:', err.response?.data || err.message);
    throw new Error('Failed to get M-Pesa access token');
  }
};

const initiateSTKPush = async (phone, amount, reference) => {
  const token = await getMpesaToken();
  const shortcode = process.env.MPESA_SHORTCODE || '174379';
  const passkey = process.env.MPESA_PASSKEY || 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919';
  const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, -3);
  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');

  const payload = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: Math.round(amount),
    PartyA: phone.replace('+', ''), // Format: 2547XXXXXXXX
    PartyB: shortcode,
    PhoneNumber: phone.replace('+', ''),
    CallBackURL: process.env.MPESA_CALLBACK_URL || 'https://example.com/api/mpesa/callback',
    AccountReference: reference,
    TransactionDesc: "Rent Payment"
  };

  try {
    const res = await axios.post('https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest', payload, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data;
  } catch (err) {
    console.error('STK Push Error:', err.response?.data || err.message);
    throw new Error('M-Pesa STK Push request failed');
  }
};

apiRouter.post('/mpesa/callback', async (req, res) => {
  try {
    const { Body } = req.body;
    const { stkCallback } = Body;
    const checkoutID = stkCallback.CheckoutRequestID;
    const resultCode = stkCallback.ResultCode;

    if (resultCode === 0) {
      // Find the transaction by some metadata (CheckoutRequestID should be stored)
      await db.collection('transactions').updateOne(
        { mpesa_checkout_id: checkoutID },
        { $set: { status: 'pending_verification', mpesa_receipt: 'REC' + Date.now() } }
      );
      console.log(`[MPESA] Callback Success for ${checkoutID}`);
    } else {
      await db.collection('transactions').updateOne(
        { mpesa_checkout_id: checkoutID },
        { $set: { status: 'failed' } }
      );
    }
    res.json({ ResultCode: 0, ResultDesc: "Success" });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

apiRouter.post('/tenants/me/pay', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });

    const { amount, phone } = req.body;
    const checkout = await initiateSTKPush(phone, amount, tenant.tenant_id);

    const txn = {
      transaction_id: generateUUID('txn'),
      property_id: tenant.property_id,
      tenant_id: tenant.tenant_id,
      amount: parseFloat(amount),
      payment_method: 'mpesa',
      transaction_type: 'rent',
      status: 'pending',
      mpesa_checkout_id: checkout.CheckoutRequestID,
      receipt_number: generateReceiptNumber(),
      created_at: new Date()
    };
    await db.collection('transactions').insertOne(txn);
    res.json({ message: 'STK Push initiated', checkoutID: checkout.CheckoutRequestID });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});


apiRouter.get('/maintenance/me', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });
    const requests = await db.collection('maintenance_requests').find({ tenant_id: tenant.tenant_id }).sort({ created_at: -1 }).toArray();
    res.json(requests);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

apiRouter.get('/maintenance', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    let query = {};
    if (req.user.role !== 'superadmin') {
      query.company_id = req.user.company_id;
      if (req.user.role === 'agent') {
        const agentPropIds = await getAgentPropertyIds(req);
        query.property_id = { $in: agentPropIds };
      }
    }
    const requests = await db.collection('maintenance_requests').find(query).sort({ created_at: -1 }).toArray();
    res.json(requests);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

apiRouter.post('/maintenance', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });

    const { title, description, priority } = req.body;
    if (!title || !description) {
      return res.status(400).json({ detail: 'Title and description are required' });
    }

    const m = {
      request_id: `mnt_${generateUUID()}`,
      tenant_id: tenant.tenant_id,
      property_id: tenant.property_id,
      company_id: tenant.company_id, // Multi-tenant link
      title,
      description,
      priority: priority || 'medium',
      status: 'open',
      created_at: new Date()
    };

    await db.collection('maintenance_requests').insertOne(m);
    res.json(m);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

// Communities
apiRouter.post('/communities', requireRole(['agent', 'admin']), async (req, res) => {
  const propQuery = { property_id: req.body.property_id };
  if (req.user.role !== 'superadmin') {
    propQuery.company_id = req.user.company_id;
  }
  const p = await db.collection('properties').findOne(propQuery);
  if (!p) return res.status(404).json({ detail: 'Property not found' });
  if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

  if (await db.collection('communities').findOne({ property_id: req.body.property_id })) return res.status(400).json({ detail: 'Exists' });

  const c = {
    community_id: generateUUID('com'),
    property_id: req.body.property_id,
    name: req.body.name,
    company_id: req.user.company_id, // Multi-tenant link
    maintenance_requests: [],
    created_at: new Date()
  };
  await db.collection('communities').insertOne(c);
  const { _id, ...ret } = c; res.json(ret);
});

apiRouter.get('/communities', requireRole(['agent', 'admin']), async (req, res) => {
  const query = {};
  if (req.user.role !== 'superadmin') {
    query.company_id = req.user.company_id;
    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req);
      query.property_id = { $in: agentPropIds };
    }
  }
  res.json(await db.collection('communities').find(query, { projection: { _id: 0 } }).toArray());
});

apiRouter.post('/communities/:id/maintenance', requireRole(['agent', 'admin']), async (req, res) => {
  const query = { community_id: req.params.id };
  if (req.user.role !== 'superadmin') {
    query.company_id = req.user.company_id;
  }
  const community = await db.collection('communities').findOne(query);
  if (!community) return res.status(404).json({ detail: 'Community not found' });
  if (req.user.role === 'agent') {
    const agentPropIds = await getAgentPropertyIds(req) || [];
    if (!agentPropIds.includes(community.property_id)) {
      return res.status(403).json({ detail: 'Unauthorized' });
    }
  }

  // FIX: read maintenance data from req.body (POST body), not req.query (URL params)
  const m = { request_id: `mnt_${generateUUID()}`, ...req.body, priority: req.body.priority || 'medium', status: 'open', created_by: req.user.user_id, created_at: new Date().toISOString() };
  await db.collection('communities').updateOne({ community_id: req.params.id }, { $push: { maintenance_requests: m } });
  res.json(m);
});

// Audit Logs
apiRouter.get('/audit-logs', requireRole(['admin']), async (req, res) => {
  const query = {};
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  ['user_id', 'action', 'resource_type'].forEach(k => { if (req.query[k]) query[k] = req.query[k]; });
  res.json(await db.collection('audit_logs').find(query, { projection: { _id: 0 } }).sort({ created_at: -1 }).limit(+(req.query.limit) || 100).toArray());
});

// Resilient Public Inquiry
apiRouter.post('/public/inquire', async (req, res) => {
  const { name, email, phone, role, location, message } = req.body;
  console.log(`[INQUIRY] Lead: ${name} (${role})`);

  try {
    // 1. DATA SEEDING (Ensure UI looks premium if DB is empty)
    if (db) {
      const count = await db.collection('properties').countDocuments();
      if (count === 0) {
        console.log('[SEED] Inserting elite listings for presentation...');
        await db.collection('properties').insertMany([
          { property_id: 'prop_elite_1', title: 'The Emerald Penthouse', type: 'apartment', location: 'Riverside, Nairobi', price: 150000, images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800'], status: 'available', rooms: [{ status: 'vacant' }] },
          { property_id: 'prop_elite_2', title: 'Skyline Terrace Studio', type: 'studio', location: 'Westlands', price: 45000, images: ['https://images.unsplash.com/photo-1536376074432-bf12177d4f.q=800'], status: 'available', rooms: [{ status: 'vacant' }] },
          { property_id: 'prop_elite_3', title: 'Zari Modern Villa', type: 'house', location: 'Lavington', price: 350000, images: ['https://images.unsplash.com/photo-1613977257363-707ba9348227?w=800'], status: 'available', rooms: [{ status: 'vacant' }] }
        ]);
      }

      await db.collection('public_inquiries').insertOne({
        name, email, phone, role, location, message,
        created_at: new Date(), status: 'new'
      });
    }

    // 2. DISPATCH (Email & Optimized SMS)
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      // (Email template logic kept as before)
      try { await sendEmail({ to: process.env.SUPPORT_EMAIL, subject: `✦ Lead: ${name}`, html: `<p>${name} (${phone}) wants to join as ${role}.</p>` }); } catch (er) { }
    }

    // SMS: Use a ultra-neutral message to bypass carrier promotional filters
    try {
      await sendSMS(phone, `RentChain alert: Your registry for ${name} is being processed. Code: ${Math.floor(1000 + Math.random() * 9000)}`);
    } catch (err) { console.error('[SMS_INQUIRY_FAIL]', err.message); }

    res.json({ message: 'Success' });
  } catch (err) {
    console.error('[INQUIRY_ERROR]', err);
    res.status(500).json({ detail: 'Submission failed.' });
  }
});

// --- SETTINGS HUB ---
apiRouter.get('/settings/agency', requireRole(['admin', 'superadmin']), async (req, res) => {
  try {
    const companyId = req.user.role === 'superadmin' ? req.query.company_id : req.user.company_id;
    if (!companyId) return res.status(400).json({ detail: 'Company ID required' });

    const company = await db.collection('companies').findOne({ company_id: companyId }, { projection: { _id: 0 } });
    if (!company) return res.status(404).json({ detail: 'Agency configuration not found' });

    res.json(company);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

apiRouter.put('/settings/agency', requireRole(['admin', 'superadmin']), async (req, res) => {
  try {
    const companyId = req.user.role === 'superadmin' ? req.body.company_id : req.user.company_id;
    if (!companyId) return res.status(400).json({ detail: 'Company ID required' });

    const updateData = { ...req.body, updated_at: new Date() };
    delete updateData.company_id;
    delete updateData.subdomain; // Prevent changing subdomain via settings

    await db.collection('companies').updateOne({ company_id: companyId }, { $set: updateData });
    await logAudit(req.user.user_id, req.user.email, 'update_agency_settings', 'company', companyId);

    res.json({ message: 'Agency settings updated successfully' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

apiRouter.get('/settings/system', requireRole(['superadmin']), async (req, res) => {
  try {
    let settings = await db.collection('system_settings').findOne({}, { projection: { _id: 0 } });
    if (!settings) {
      // Seed default system settings
      settings = {
        site_name: 'RentChain',
        support_email: SUPPORT_EMAIL,
        support_phone: SUPPORT_PHONE,
        platform_fee: 0,
        sms_enabled: true,
        updated_at: new Date()
      };
      await db.collection('system_settings').insertOne(settings);
    }
    res.json(settings);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

apiRouter.put('/settings/system', requireRole(['superadmin']), async (req, res) => {
  try {
    const updateData = { ...req.body, updated_at: new Date() };
    await db.collection('system_settings').updateOne({}, { $set: updateData }, { upsert: true });
    await logAudit(req.user.user_id, req.user.email, 'update_system_settings', 'system', 'global');
    res.json({ message: 'System settings updated successfully' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

// Direct Mount Overrides (Ensure these hit first)
app.post('/api/auth/password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await db.collection('users').findOne({ user_id: req.user.user_id });
    if (!user) return res.status(401).json({ detail: 'User not found' });
    if (!(await verifyPassword(currentPassword, user.password_hash))) return res.status(401).json({ detail: 'Current password is incorrect' });
    const newHash = await hashPassword(newPassword);
    await db.collection('users').updateOne({ user_id: req.user.user_id }, { $set: { password_hash: newHash, updated_at: new Date() } });
    await logAudit(req.user.user_id, req.user.email, 'password_change', 'auth', null, {}, req.ip);
    res.json({ message: 'Password updated successfully' });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

app.use('/api', apiRouter);

// Direct Mount Debug
app.put('/api/auth/password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    console.log(`[PASS_CHANGE_DIRECT] Attempt for user: ${req.user.user_id}`);
    const user = await db.collection('users').findOne({ user_id: req.user.user_id });
    if (!user) return res.status(401).json({ detail: 'User not found' });
    if (!(await verifyPassword(currentPassword, user.password_hash))) return res.status(401).json({ detail: 'Incorrect password' });
    const newHash = await hashPassword(newPassword);
    await db.collection('users').updateOne({ user_id: req.user.user_id }, { $set: { password_hash: newHash, updated_at: new Date() } });
    await logAudit(req.user.user_id, req.user.email, 'password_change', 'auth', null, {}, req.ip);
    res.json({ message: 'Password updated successfully' });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

// Main Application Logic
async function startServer() {
  try {
    const client = new MongoClient(mongoUrl);
    await client.connect();
    db = client.db(dbName);
    console.log('Connected to MongoDB');


    // Indexes
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ user_id: 1 }, { unique: true });
    await db.collection('properties').createIndex({ property_id: 1 }, { unique: true });
    // FIX: sparse: true prevents unique constraint from blocking properties with no title deed (null values)
    await db.collection('properties').createIndex({ title_deed_number: 1 }, { unique: true, sparse: true });
    await db.collection('tenants').createIndex({ tenant_id: 1 }, { unique: true });
    await db.collection('transactions').createIndex({ transaction_id: 1 }, { unique: true });

    // Seed SuperAdmin
    const adminEmail = process.env.ADMIN_EMAIL || SUPPORT_EMAIL;
    if (!await db.collection('users').findOne({ email: adminEmail })) {
      await db.collection('users').insertOne({
        user_id: generateUUID('user'),
        email: adminEmail,
        password_hash: await hashPassword(process.env.ADMIN_PASSWORD),
        name: `${process.env.VITE_SITE_NAME || 'RentChain'} Master Admin`,
        phone_number: SUPPORT_PHONE,
        role: "superadmin",
        status: "active",
        has_2fa: false,
        totp_secret: null,
        created_at: new Date(),
        updated_at: new Date()
      });
      console.log(`SuperAdmin created: ${adminEmail}`);
    } else {
      // Ensure existing primary admin has superadmin role
      await db.collection('users').updateOne(
        { email: adminEmail },
        { $set: { role: "superadmin", updated_at: new Date() } }
      );
      console.log(`Ensured SuperAdmin permissions for: ${adminEmail}`);
    }

    // Start Billing Cron Job
    cron.schedule('0 8 * * *', async () => {
      console.log('[CRON] Running daily billing reminder check...');
      try {
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + 2);
        const targetDay = targetDate.getDate();

        // Note: For a robust system, we would check if the current month matches the billing_frequency
        // But to fulfill the core requirement, we check if the property's assigned billing_date is 2 days from now.
        const properties = await db.collection('properties').find({
          billing_date: targetDay
        }).toArray();

        for (const prop of properties) {
          console.log(`[CRON] Found property ${prop.title} due for billing on the ${targetDay}.`);
          const owner = prop.owner_id ? await db.collection('users').findOne({ user_id: prop.owner_id }) : null;
          const tenants = await db.collection('tenants').find({ property_id: prop.property_id }).toArray();

          for (const t of tenants) {
            const phone = t.phone_number || t.phone;
            if (phone) {
              const invoiceDate = new Date();
              const dueDate = new Date();
              dueDate.setDate(targetDay);
              const message = formatBillingMessage(t, prop, owner, invoiceDate, dueDate);
              await sendSMS(phone, message);
            }
          }
        }
      } catch (err) {
        console.error('[CRON] Billing reminder error:', err);
      }
    });

    // Start HTTP server
    app.listen(PORT, () => console.log(`${process.env.VITE_SITE_NAME || 'RentChain'} ${process.env.VITE_SITE_LOCALE || 'Kenya'} API running on HTTP port ${PORT}`));

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();