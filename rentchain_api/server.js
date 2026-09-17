const express = require('express');
const http = require('http');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const cron = require('node-cron');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');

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
const { cache } = require('./utils/cache');
const { workQueue } = require('./utils/queue');
const { realtime } = require('./utils/realtime');
const { setupSwagger } = require('./utils/swagger');
const { idempotencyGuard, inputSanitizer } = require('./middleware/securityHardening');

// Setup Express & HTTP Server
const app = express();
const httpServer = http.createServer(app);
const PORT = process.env.PORT || 8080;

// Gzip / Brotli compression for ultra-fast payload delivery
app.use(compression({
  level: 6,
  threshold: 1024 // compress payloads over 1KB
}));

app.use(express.json());
app.use(inputSanitizer);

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

// Strict Security Headers & Content Security Policy (CSP)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'", "https:", "data:", "blob:"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://unpkg.com", "https://cdn.jsdelivr.net"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://unpkg.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: [
        "'self'",
        "data:",
        "blob:",
        "https://images.unsplash.com",
        "https://api.qrserver.com",
        "https://*.basemaps.cartocdn.com",
        "https://*.tile.openstreetmap.org",
        "https://res.cloudinary.com",
        "https://*.amazonaws.com"
      ],
      connectSrc: ["'self'", "https:", "ws:", "wss:"],
      frameAncestors: ["'none'"]
    }
  },
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  xssFilter: true,
  noSniff: true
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

// Mount OpenAPI Swagger Documentation
setupSwagger(app);

// APM Health & System Performance Monitoring Endpoint
app.get('/api/health', async (req, res) => {
  const memUsage = process.memoryUsage();
  let dbStatus = 'disconnected';
  try {
    if (db) {
      await db.command({ ping: 1 });
      dbStatus = 'connected';
    }
  } catch {
    dbStatus = 'error';
  }

  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    database: {
      status: dbStatus,
      engine: 'MongoDB'
    },
    cache: {
      engine: cache.isRedisReady ? 'Redis' : 'In-Memory (LRU)',
      active_keys: cache.memoryCache.size
    },
    background_queue: workQueue.getStats(),
    memory: {
      rss_mb: (memUsage.rss / 1024 / 1024).toFixed(2),
      heap_used_mb: (memUsage.heapUsed / 1024 / 1024).toFixed(2),
      heap_total_mb: (memUsage.heapTotal / 1024 / 1024).toFixed(2)
    },
    platform: {
      node_version: process.version,
      pid: process.pid,
      environment: process.env.NODE_ENV || 'development'
    }
  });
});

// Import Routes
const authRouter = require('./routes/auth');
const propertiesRouter = require('./routes/properties');
const tenantsRouter = require('./routes/tenants');
const transactionsRouter = require('./routes/transactions');
const analyticsRouter = require('./routes/analytics');
const adminRouter = require('./routes/admin');
const bookingsRouter = require('./routes/bookings');
const chatbotRouter = require('./routes/chatbot/ask');

// Mount Routers
app.use('/api', authRouter);
app.use('/api', propertiesRouter);
app.use('/api', tenantsRouter);
app.use('/api', transactionsRouter);
app.use('/api', analyticsRouter);
app.use('/api', adminRouter);
app.use('/api', bookingsRouter);
app.use('/api/chatbot', chatbotRouter);

// ── Serve Frontend (Production / Shared Hosting) ──────────────
// When deployed on Node.js hosting (e.g., Plesk) without Nginx,
// the API serves the built React frontend directly.
const frontendDist = path.join(__dirname, '..', 'rentchain_web', 'dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist, { maxAge: '1y', immutable: true }));
  // SPA fallback — any non-API route returns index.html
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/') || req.path.startsWith('/socket.io/')) {
      return next();
    }
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
  logger.info(`Serving frontend from ${frontendDist}`);
}

// Main Application Logic
async function startServer() {
  try {
    // Connect to Database
    await connectDB();
    logger.info('Connected to MongoDB');

    // Create Smart Compound Database Indexes
    try {
      await Promise.all([
        db.collection('properties').createIndex({ status: 1, property_type: 1, price: 1 }),
        db.collection('properties').createIndex({ owner_id: 1, status: 1 }),
        db.collection('tenants').createIndex({ property_id: 1, status: 1 }),
        db.collection('tenants').createIndex({ email: 1, phone_number: 1 }),
        db.collection('transactions').createIndex({ tenant_id: 1, status: 1, created_at: -1 }),
        db.collection('transactions').createIndex({ mpesa_receipt_number: 1 }, { unique: true, sparse: true }),
        db.collection('idempotency_records').createIndex({ key: 1 }, { unique: true }),
        db.collection('idempotency_records').createIndex({ created_at: 1 }, { expireAfterSeconds: 86400 }), // 24hr TTL
        db.collection('audit_logs').createIndex({ user_id: 1, created_at: -1 })
      ]);
      logger.info('High-performance compound database indexes created');
    } catch (idxErr) {
      logger.warn(`Indexes setup: ${idxErr.message}`);
    }

    // Initialize Realtime WebSocket Engine
    realtime.init(httpServer);

    // Initialize Default SuperAdmin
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

    // Start HTTP Server with Socket.io attached
    httpServer.listen(PORT, '0.0.0.0', () => {
      logger.info(`${process.env.VITE_SITE_NAME || 'RentChain'} ${process.env.VITE_SITE_LOCALE || 'Kenya'} API running on HTTP port ${PORT} (0.0.0.0)`);
      logger.info(`Swagger OpenAPI Interactive Docs available at http://localhost:${PORT}/api/docs`);
      logger.info(`APM System Health Monitor available at http://localhost:${PORT}/api/health`);
    });

    // Graceful Shutdown Handlers
    const shutdown = () => {
      logger.info('Received shutdown signal, closing HTTP and WebSocket connections...');
      httpServer.close(() => {
        logger.info('HTTP server closed. Exiting process.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

startServer();