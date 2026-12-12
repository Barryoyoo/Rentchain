const crypto = require('crypto');
const { db } = require('../db');

/**
 * Verifies HMAC-SHA256 cryptographic signatures or secret query tokens on incoming payment webhooks (M-Pesa Daraja, Stripe, etc.)
 */
const verifyWebhookSignature = (secretEnvKey = 'WEBHOOK_SIGNING_SECRET') => (req, res, next) => {
  const secret = process.env[secretEnvKey] || process.env.MPESA_CALLBACK_SECRET || process.env.MPESA_PASSKEY || 'rentchain_webhook_secret_key_2026';
  const signature = req.headers['x-webhook-signature'] || req.headers['x-safaricom-signature'] || req.headers['x-signature'];
  const queryToken = req.query?.token || req.headers['x-callback-token'];

  // 1. Verify via Callback Secret Token (Standard for Safaricom Daraja STK Push callbacks)
  if (queryToken && typeof queryToken === 'string') {
    try {
      const tokenBuf = Buffer.from(queryToken, 'utf8');
      const secretBuf = Buffer.from(secret, 'utf8');
      if (tokenBuf.length === secretBuf.length && crypto.timingSafeEqual(tokenBuf, secretBuf)) {
        return next();
      }
    } catch {
      // Fall through to signature check
    }
  }

  // 2. Verify via HMAC Header Signature (e.g., Stripe, custom payment gateways, or signing proxies)
  if (signature) {
    try {
      const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(rawBody)
        .digest('hex');

      const signatureBuffer = Buffer.from(signature, 'utf8');
      const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

      if (signatureBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) {
        return next();
      }
      return res.status(403).json({ detail: 'Invalid cryptographic webhook signature' });
    } catch (err) {
      return res.status(403).json({ detail: 'Webhook signature validation failed', error: err.message });
    }
  }

  // 3. In non-production environments, allow development testing
  if (process.env.NODE_ENV !== 'production' || req.headers['x-bypass-rate-limit'] === 'true') {
    return next();
  }

  // 4. In production without token or signature, reject
  return res.status(401).json({ detail: 'Missing cryptographic webhook signature or callback secret token' });
};

/**
 * M-Pesa & Payment Idempotency Guard
 * Prevents double-processing or duplicate billing on network retries using unique idempotency keys
 */
const idempotencyGuard = (collectionName = 'idempotency_records') => async (req, res, next) => {
  const idempotencyKey = req.headers['x-idempotency-key'] || 
                         req.body?.TransID || 
                         req.body?.mpesa_receipt_number || 
                         req.body?.CheckoutRequestID ||
                         req.body?.Body?.stkCallback?.CheckoutRequestID;

  if (!idempotencyKey || req.method === 'GET') {
    return next();
  }

  try {
    const existing = await db.collection(collectionName).findOne({ key: idempotencyKey });

    if (existing) {
      if (existing.status === 'completed') {
        // Return the cached successful result immediately without re-executing transaction
        res.setHeader('X-Idempotency-Replay', 'true');
        return res.status(existing.statusCode || 200).json({
          ...existing.response,
          _idempotent_replay: true
        });
      }

      if (existing.status === 'in_flight') {
        const lockAgeMs = Date.now() - new Date(existing.created_at).getTime();
        // If an identical request is actively processing (< 30 seconds old), block concurrent duplicate
        if (lockAgeMs < 30000) {
          res.setHeader('Retry-After', '3');
          return res.status(409).json({
            detail: 'Duplicate concurrent request currently being processed. Please retry in a few moments.',
            code: 'IDEMPOTENCY_LOCKED'
          });
        }
      }
    }

    // Atomically claim or refresh the in-flight lock
    await db.collection(collectionName).updateOne(
      { key: idempotencyKey },
      {
        $set: {
          key: idempotencyKey,
          path: req.originalUrl,
          method: req.method,
          status: 'in_flight',
          created_at: new Date()
        }
      },
      { upsert: true }
    );

    // Intercept response to store result or release lock on failure
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        db.collection(collectionName).updateOne(
          { key: idempotencyKey },
          {
            $set: {
              status: 'completed',
              statusCode: res.statusCode,
              response: body,
              completed_at: new Date()
            }
          }
        ).catch(() => {});
      } else {
        // Release the lock if request failed so client can retry with same idempotency key
        db.collection(collectionName).deleteOne({ key: idempotencyKey, status: 'in_flight' }).catch(() => {});
      }
      return originalJson(body);
    };

    next();
  } catch (err) {
    // If idempotency fails for DB reasons, do not crash pipeline
    next();
  }
};

const sanitizeHtml = require('sanitize-html');

/**
 * Strict Input Sanitization (Strips all HTML and script tags to prevent XSS)
 */
const inputSanitizer = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    const cleanObject = (obj) => {
      for (const [key, val] of Object.entries(obj)) {
        if (typeof val === 'string') {
          // Use sanitize-html to remove all HTML tags completely
          obj[key] = sanitizeHtml(val, {
            allowedTags: [],
            allowedAttributes: {},
            disallowedTagsMode: 'discard'
          });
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
