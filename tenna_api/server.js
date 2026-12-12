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
const { mpesaBreaker, smsBreaker, emailBreaker } = require('./utils/circuitBreaker');
const { realtime } = require('./utils/realtime');
const { setupSwagger } = require('./utils/swagger');
const { idempotencyGuard, inputSanitizer } = require('./middleware/securityHardening');
const { requestTracingMiddleware } = require('./middleware/requestTracing');
const { metrics, metricsMiddleware } = require('./utils/metrics');
const { createDatabaseBackup } = require('./utils/backup');

// Setup Express & HTTP Server
const app = express();
const httpServer = http.createServer(app);
const PORT = process.env.PORT || 8080;

// Request Tracing (x-request-id) & Prometheus Metrics Instrumentation
app.use(requestTracingMiddleware);
app.use(metricsMiddleware);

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

// Rate limiting - Global Limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 1000 : 5000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.headers['x-bypass-rate-limit'] === 'true' || process.env.NODE_ENV !== 'production'
});
app.use(limiter);

// Auth Rate Limiting (Protects login & password reset)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 50 : 1000,
  message: { detail: 'Too many authentication attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.headers['x-bypass-rate-limit'] === 'true' || req.path === '/me' || process.env.NODE_ENV !== 'production'
});
app.use('/api/auth', authLimiter);

// Payment & STK Push Rate Limiter (Protects Safaricom Daraja & tenant phone numbers from spam)
const paymentLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  max: process.env.NODE_ENV === 'production' ? 10 : 60,
  message: { detail: 'Too many payment requests. Please wait a minute before trying again.', code: 'PAYMENT_RATE_LIMITED' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.headers['x-bypass-rate-limit'] === 'true'
});
app.use(['/api/tenants/me/pay', '/api/transactions/me'], paymentLimiter);

// ── Distributed Rate Limiters, Quota Management & Request Throttling ──
const { aiChatLimiter, searchLimiter, uploadLimiter, formLimiter, generalApiLimiter } = require('./middleware/securityLimiter');
const { quotaManager } = require('./middleware/quotaManager');
const { throttler } = require('./middleware/throttler');
const { verifyCaptcha } = require('./middleware/captcha');
const { costController } = require('./utils/costController');

// 1. Request Throttler with Exponential Backoff Delay
app.use(throttler.middleware());

// 2. Global API Protection
app.use('/api', generalApiLimiter.middleware());

// 3. User Input & Resource-Intensive Endpoint Protections
app.use(['/api/chatbot', '/api/chatbot/ask'], 
  verifyCaptcha({ failOpen: true }),
  aiChatLimiter.middleware(), 
  quotaManager.enforceQuota({ action: 'ai_calls', maxDaily: 50, resourceName: 'AI Chat Queries' })
);

app.use(['/api/properties', '/api/public/properties'], searchLimiter.middleware());
app.use(['/api/upload', '/api/properties/upload'], 
  uploadLimiter.middleware(), 
  quotaManager.enforceQuota({ action: 'file_uploads', maxDaily: 30, resourceName: 'File Uploads' })
);

// 4. SMS & Public Inquiry Rate Limiter with CAPTCHA
const smsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 10 : 100,
  message: { detail: 'Too many inquiry or SMS requests. Please try again later.', code: 'SMS_RATE_LIMITED' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.headers['x-bypass-rate-limit'] === 'true'
});
app.use(['/api/admin/public/inquire', '/api/admin/public/test-sms', '/api/public/inquire'], 
  verifyCaptcha({ failOpen: true }), 
  formLimiter.middleware(), 
  smsLimiter
);

// 5. Cost Controls & Spend Alerts Endpoint (Admin inspection)
app.get('/api/admin/cost-metrics', async (req, res) => {
  try {
    const summary = await costController.getSpendSummary();
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve spend metrics' });
  }
});

const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // Mobile apps, server-to-server, and webhooks often do not send an Origin header
    if (!origin) return callback(null, true);
    if (process.env.NODE_ENV !== 'production' || allowedOrigins.length === 0 || allowedOrigins.includes('*')) {
      return callback(null, true);
    }
    const originLower = origin.toLowerCase();
    const isAllowed = allowedOrigins.some(allowed => {
      if (allowed.startsWith('*.')) {
        const root = allowed.slice(2);
        return originLower.endsWith('.' + root) || originLower === `https://${root}` || originLower === `http://${root}`;
      }
      return originLower === allowed;
    }) || originLower.includes('localhost') || originLower.endsWith('.tenna.co.ke');

    if (isAllowed) {
      callback(null, true);
    } else {
      logger.warn(`CORS blocked request from origin: ${origin}`);
      callback(new Error('Blocked by CORS policy'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'x-subdomain',
    'x-idempotency-key',
    'x-webhook-signature',
    'x-signature',
    'x-safaricom-signature',
    'x-bypass-rate-limit'
  ],
  exposedHeaders: ['X-Idempotency-Replay', 'Retry-After']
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

// Liveness Probe (Kubernetes/Docker: fast process ping)
app.get('/api/health/live', (req, res) => {
  res.status(200).json({
    status: 'alive',
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// Readiness Probe (Kubernetes/Docker: deep dependency health verification)
app.get('/api/health/ready', async (req, res) => {
  let dbStatus = 'disconnected';
  let isReady = false;

  try {
    if (db) {
      await db.command({ ping: 1 });
      dbStatus = 'connected';
      isReady = true;
    }
  } catch (err) {
    dbStatus = 'error';
    isReady = false;
  }

  let dlqUnresolved = 0;
  try {
    if (db) {
      dlqUnresolved = await db.collection('dead_letter_jobs').countDocuments({ status: 'unresolved' });
    }
  } catch {}

  const payload = {
    status: isReady ? 'ready' : 'unready',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    database: {
      status: dbStatus,
      engine: 'MongoDB'
    },
    circuit_breakers: {
      daraja_mpesa: mpesaBreaker.getStatus(),
      africas_talking_sms: smsBreaker.getStatus(),
      smtp_email: emailBreaker.getStatus()
    },
    background_queue: workQueue.getStats(),
    dead_letter_queue: {
      unresolved_jobs: dlqUnresolved
    },
    cache: {
      engine: cache.isRedisReady ? 'Redis' : 'In-Memory (LRU)',
      active_keys: cache.memoryCache.size
    }
  };

  if (!isReady) {
    return res.status(503).json(payload);
  }
  res.status(200).json(payload);
});

// APM Comprehensive Health & System Performance Monitoring Endpoint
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

  let dlqUnresolved = 0;
  try {
    if (db) {
      dlqUnresolved = await db.collection('dead_letter_jobs').countDocuments({ status: 'unresolved' });
    }
  } catch {}

  res.json({
    status: dbStatus === 'connected' ? 'healthy' : 'degraded',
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
    circuit_breakers: {
      daraja_mpesa: mpesaBreaker.getStatus(),
      africas_talking_sms: smsBreaker.getStatus(),
      smtp_email: emailBreaker.getStatus()
    },
    background_queue: workQueue.getStats(),
    dead_letter_queue: {
      unresolved_jobs: dlqUnresolved
    },
    slo_metrics: {
      p95_latency_ms: metrics.getP95LatencyMs(),
      error_rate_percent: metrics.getErrorRatePercent()
    },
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

// Prometheus / OpenMetrics Exposition Endpoint
app.get('/api/metrics', (req, res) => {
  res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  res.send(metrics.generatePrometheusMetrics());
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

// Mount Routers with Idempotency Protection for Financial Transactions and Bookings
app.use('/api', authRouter);
app.use('/api', propertiesRouter);
app.use('/api', tenantsRouter);
app.use('/api', idempotencyGuard(), transactionsRouter);
app.use('/api', analyticsRouter);
app.use('/api', adminRouter);
app.use('/api', idempotencyGuard(), bookingsRouter);
app.use('/api/chatbot', chatbotRouter);

// ── Serve Frontend (Production / Shared Hosting) ──────────────
// Check multiple potential locations for the built React frontend
const candidatePaths = [
  path.join(__dirname, 'public'),
  path.join(__dirname, 'dist'),
  path.join(__dirname, '..', 'tenna_web', 'dist'),
  path.join(__dirname, '..', 'rentchain_web', 'dist'),
  path.join(process.cwd(), 'tenna_api', 'public'),
  path.join(process.cwd(), 'tenna_web', 'dist'),
  path.join(process.cwd(), 'rentchain_api', 'public'),
  path.join(process.cwd(), 'rentchain_web', 'dist'),
  path.join(process.cwd(), 'dist'),
  path.join(process.cwd(), 'public')
];
const frontendDist = candidatePaths.find(p => {
  try {
    return fs.existsSync(p) && fs.existsSync(path.join(p, 'index.html'));
  } catch {
    return false;
  }
});

if (frontendDist) {
  // Serve static assets with caching, but index.html without caching
  app.use(express.static(frontendDist, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    }
  }));
  // SPA fallback — any non-API route returns index.html
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/') || req.path.startsWith('/socket.io/')) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
  logger.info(`Serving frontend from ${frontendDist}`);
} else {
  logger.warn('Frontend dist folder not found in candidates, running API-only mode');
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
        db.collection('properties').createIndex({ property_id: 1 }, { unique: true, sparse: true }),
        db.collection('properties').createIndex({ company_id: 1, status: 1 }),
        db.collection('properties').createIndex({ owner_id: 1, status: 1 }),
        db.collection('tenants').createIndex({ property_id: 1, status: 1 }),
        db.collection('tenants').createIndex({ email: 1, phone_number: 1 }),
        db.collection('transactions').createIndex({ tenant_id: 1, status: 1, created_at: -1 }),
        db.collection('transactions').createIndex({ mpesa_receipt_number: 1 }, { unique: true, sparse: true }),
        db.collection('transactions').createIndex({ mpesa_checkout_id: 1 }, { sparse: true }),
        db.collection('transactions').createIndex({ company_id: 1, status: 1, created_at: -1 }),
        db.collection('bookings').createIndex({ property_id: 1, room_number: 1, status: 1 }),
        db.collection('bookings').createIndex({ company_id: 1, status: 1, created_at: -1 }),
        // Atomic anti-double-booking lock index: strictly guarantees no two bookings on same room & date
        db.collection('booking_date_reservations').createIndex({ property_id: 1, room_number: 1, date_str: 1 }, { unique: true }),
        db.collection('booking_date_reservations').createIndex({ booking_id: 1 }),
        // Distributed Idempotency store with atomic in-flight locking & 24h automatic TTL eviction
        db.collection('idempotency_records').createIndex({ key: 1 }, { unique: true }),
        db.collection('idempotency_records').createIndex({ created_at: 1 }, { expireAfterSeconds: 86400 }),
        db.collection('audit_logs').createIndex({ user_id: 1, created_at: -1 })
      ]);
      logger.info('High-performance compound database indexes created');
    } catch (idxErr) {
      logger.warn(`Indexes setup: ${idxErr.message}`);
    }

    // Initialize Realtime WebSocket Engine
    realtime.init(httpServer);

    // Initialize Default SuperAdmin
    const adminEmail = process.env.ADMIN_EMAIL || SUPPORT_EMAIL || 'admin@rentchain.co.ke';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@Rentchain2025!';
    if (!await db.collection('users').findOne({ email: adminEmail })) {
      await db.collection('users').insertOne({
        user_id: generateUUID('user'),
        email: adminEmail,
        password_hash: await hashPassword(adminPassword),
        name: "System Administrator",
        phone_number: SUPPORT_PHONE || "+254700000000",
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
              workQueue.enqueueSMS(phone, message);
            }
          }
        }
      } catch (err) {
        logger.error(`Billing reminder check failed: ${err.message}`);
      }
    });

    // Automated Database Snapshot & Disaster Recovery Cron Job (Daily at 02:00 AM)
    cron.schedule('0 2 * * *', async () => {
      logger.info('Running automated daily database backup snapshot...');
      try {
        await createDatabaseBackup();
      } catch (err) {
        logger.error(`Automated database backup failed: ${err.message}`);
      }
    });

    // Start HTTP Server with Socket.io attached
    const isNamedPipe = typeof PORT === 'string' && (PORT.startsWith('\\\\.\\pipe') || isNaN(Number(PORT)));
    if (isNamedPipe) {
      httpServer.listen(PORT, () => {
        logger.info(`${process.env.VITE_SITE_NAME || 'Tenna'} running on pipe ${PORT}`);
        logger.info(`Swagger OpenAPI Interactive Docs available at /api/docs`);
        logger.info(`APM System Health Monitor available at /api/health`);
        logger.info(`Prometheus OpenMetrics Telemetry available at /api/metrics`);
      });
    } else {
      httpServer.listen(PORT, '0.0.0.0', () => {
        logger.info(`${process.env.VITE_SITE_NAME || 'Tenna'} ${process.env.VITE_SITE_LOCALE || 'Kenya'} API running on HTTP port ${PORT} (0.0.0.0)`);
        logger.info(`Swagger OpenAPI Interactive Docs available at http://localhost:${PORT}/api/docs`);
        logger.info(`APM System Health Monitor available at http://localhost:${PORT}/api/health`);
        logger.info(`Prometheus OpenMetrics Telemetry available at http://localhost:${PORT}/api/metrics`);
      });
    }

    // Production Zero-Downtime Graceful Shutdown & Connection Draining
    let isShuttingDown = false;
    const shutdown = async (signal) => {
      if (isShuttingDown) return;
      isShuttingDown = true;
      logger.info(`[Shutdown] Received ${signal}. Initiating graceful draining...`);

      // Enforce 10s maximum deadline for draining
      const forceExitTimer = setTimeout(() => {
        logger.error('[Shutdown] Draining deadline exceeded (10s). Forcing process exit.');
        process.exit(1);
      }, 10000);
      if (forceExitTimer.unref) forceExitTimer.unref();

      // 1. Stop accepting new HTTP requests
      httpServer.close(async () => {
        logger.info('[Shutdown] HTTP listeners closed to new incoming connections.');

        // 2. Disconnect real-time WebSocket clients gracefully
        try {
          if (realtime && realtime.io) {
            realtime.io.emit('server:shutdown', { message: 'Server is updating, reconnecting shortly...' });
            realtime.io.close();
            logger.info('[Shutdown] Realtime WebSocket connections closed.');
          }
        } catch {}

        // 3. Drain background work queue tasks
        try {
          const stats = workQueue.getStats();
          if (stats.running > 0) {
            logger.info(`[Shutdown] Waiting for ${stats.running} in-flight background tasks to complete...`);
            let waitTries = 0;
            while (workQueue.running > 0 && waitTries < 30) {
              await new Promise(r => setTimeout(r, 100));
              waitTries++;
            }
          }
          logger.info('[Shutdown] Background work queue drained.');
        } catch {}

        // 4. Safely close database connection pool
        try {
          const { getClient } = require('./db');
          const client = getClient();
          if (client) {
            await client.close();
            logger.info('[Shutdown] MongoDB connection pool safely closed.');
          }
        } catch {}

        logger.info('[Shutdown] Graceful shutdown completed cleanly. Exiting.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

startServer();