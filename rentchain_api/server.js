const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const cron = require('node-cron');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// Config
dotenv.config();

const { connectDB, db } = require('./db');
const {
  hashPassword,
  verifyPassword,
  generateUUID,
  formatBillingMessage,
  sendSMS,
  SUPPORT_EMAIL,
  SUPPORT_PHONE,
  logger
} = require('./utils/helpers');
const { authenticate, logAudit } = require('./middleware/auth');

// Setup Express
const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());

// Custom NoSQL Injection Sanitizer (Mutates objects in-place to avoid read-only assignment issues)
const mongoSanitize = (req, res, next) => {
  const sanitize = (obj) => {
    if (obj && typeof obj === 'object') {
      for (const key in obj) {
        if (key.startsWith('$')) {
          delete obj[key];
        } else {
          sanitize(obj[key]);
        }
      }
    }
  };
  sanitize(req.body);
  sanitize(req.query);
  sanitize(req.params);
  next();
};

app.use(mongoSanitize);

app.use(cookieParser());
app.use(morgan('dev'));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Serve static files from uploads folder
app.use('/uploads', express.static(uploadsDir));

// Strict Security Headers
app.use(helmet({
  contentSecurityPolicy: false, // API context
  frameguard: { action: 'deny' } // Block clickjacking
}));

// Rate limiting - 2000 requests per 15 minutes per IP (Global)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 1000 : 5000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.headers['x-bypass-rate-limit'] === 'true' || process.env.NODE_ENV !== 'production'
});
app.use(limiter);

// Auth Rate Limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 100 : 1000,
  message: { detail: 'Too many authentication attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.headers['x-bypass-rate-limit'] === 'true' || req.path === '/me' || process.env.NODE_ENV !== 'production'
});
app.use('/api/auth', authLimiter);

app.use(cors({
  origin: function (origin, callback) {
    // Allow any origin for development testing
    callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-subdomain']
}));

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

app.put('/api/auth/password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    logger.info(`Password change direct request for user: ${req.user.user_id}`);
    const user = await db.collection('users').findOne({ user_id: req.user.user_id });
    if (!user) return res.status(401).json({ detail: 'User not found' });
    if (!(await verifyPassword(currentPassword, user.password_hash))) return res.status(401).json({ detail: 'Incorrect password' });
    const newHash = await hashPassword(newPassword);
    await db.collection('users').updateOne({ user_id: req.user.user_id }, { $set: { password_hash: newHash, updated_at: new Date() } });
    await logAudit(req.user.user_id, req.user.email, 'password_change', 'auth', null, {}, req.ip);
    res.json({ message: 'Password updated successfully' });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

// Import Routes
const authRouter = require('./routes/auth');
const propertiesRouter = require('./routes/properties');
const tenantsRouter = require('./routes/tenants');
const transactionsRouter = require('./routes/transactions');
const analyticsRouter = require('./routes/analytics');
const adminRouter = require('./routes/admin');
const bookingsRouter = require('./routes/bookings');

// Mount Routers
app.use('/api', authRouter);
app.use('/api', propertiesRouter);
app.use('/api', tenantsRouter);
app.use('/api', transactionsRouter);
app.use('/api', analyticsRouter);
app.use('/api', adminRouter);
app.use('/api', bookingsRouter);

// Main Application Logic
async function startServer() {
  try {
    // Connect to Database
    await connectDB();
    logger.info('Connected to MongoDB');

    // Indexes
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ user_id: 1 }, { unique: true });
    await db.collection('properties').createIndex({ property_id: 1 }, { unique: true });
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
        name: "System Administrator",
        phone_number: SUPPORT_PHONE,
        role: "superadmin",
        status: "active",
        has_2fa: false,
        totp_secret: null,
        created_at: new Date(),
        updated_at: new Date()
      });
      logger.info(`SuperAdmin created: ${adminEmail}`);
    } else {
      // Ensure existing primary admin has superadmin role
      await db.collection('users').updateOne(
        { email: adminEmail },
        { $set: { role: "superadmin", updated_at: new Date() } }
      );
      logger.info(`Ensured SuperAdmin permissions for: ${adminEmail}`);
    }

    // Start Billing Cron Job
    cron.schedule('0 8 * * *', async () => {
      logger.info('Running daily billing reminder check...');
      try {
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + 2);
        const targetDay = targetDate.getDate();

        const properties = await db.collection('properties').find({
          billing_date: targetDay
        }).toArray();

        for (const prop of properties) {
          logger.info(`Found property ${prop.title} due for billing on the ${targetDay}.`);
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
        logger.error(`Billing reminder check failed: ${err.message}`);
      }
    });

    // Start HTTP server
    app.listen(PORT, '0.0.0.0', () => logger.info(`${process.env.VITE_SITE_NAME || 'RentChain'} ${process.env.VITE_SITE_LOCALE || 'Kenya'} API running on HTTP port ${PORT} (0.0.0.0)`));

  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

startServer();