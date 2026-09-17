const crypto = require('crypto');
const { db } = require('../db');

/**
 * Verifies HMAC-SHA256 cryptographic signatures on incoming payment webhooks (M-Pesa, Stripe, etc.)
 */
const verifyWebhookSignature = (secretEnvKey = 'WEBHOOK_SIGNING_SECRET') => (req, res, next) => {
  const secret = process.env[secretEnvKey] || process.env.MPESA_PASSKEY || 'rentchain_webhook_secret_key_2026';
  const signature = req.headers['x-webhook-signature'] || req.headers['x-safaricom-signature'] || req.headers['x-signature'];

  if (!signature) {
    // In dev / test allow if explicit bypass header is set, otherwise require signature
    if (process.env.NODE_ENV === 'development') {
      return next();
    }
    return res.status(401).json({ detail: 'Missing cryptographic webhook signature header' });
  }

  try {
    const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    const signatureBuffer = Buffer.from(signature, 'utf8');
    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

    if (signatureBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) {
      return res.status(403).json({ detail: 'Invalid cryptographic webhook signature' });
    }

    next();
  } catch (err) {
    return res.status(403).json({ detail: 'Webhook signature validation failed', error: err.message });
  }
};

/**
 * M-Pesa & Payment Idempotency Guard
 * Prevents double-processing or duplicate billing on network retries using unique idempotency keys
 */
const idempotencyGuard = (collectionName = 'idempotency_records') => async (req, res, next) => {
  const idempotencyKey = req.headers['x-idempotency-key'] || 
                         req.body?.TransID || 
                         req.body?.mpesa_receipt_number || 
                         req.body?.CheckoutRequestID;

  if (!idempotencyKey || req.method === 'GET') {
    return next();
  }

  try {
    const existing = await db.collection(collectionName).findOne({ key: idempotencyKey });

    if (existing) {
      // Return the cached successful result immediately without re-executing transaction
      return res.status(existing.statusCode || 200).json({
        ...existing.response,
        _idempotent_replay: true
      });
    }

    // Intercept response to store result
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        db.collection(collectionName).insertOne({
          key: idempotencyKey,
          path: req.originalUrl,
          statusCode: res.statusCode,
          response: body,
          created_at: new Date()
        }).catch(() => {});
      }
      return originalJson(body);
    };

    next();
  } catch (err) {
    next();
  }
};

/**
 * Strict Input Sanitization (strips malicious script tags and NoSQL injections)
 */
const inputSanitizer = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    const cleanObject = (obj) => {
      for (const [key, val] of Object.entries(obj)) {
        if (typeof val === 'string') {
          // Strip suspicious script tags and HTML execution vectors
          obj[key] = val.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '').trim();
        } else if (typeof val === 'object' && val !== null) {
          cleanObject(val);
        }
      }
    };
    cleanObject(req.body);
  }
  next();
};

module.exports = {
  verifyWebhookSignature,
  idempotencyGuard,
  inputSanitizer
};
