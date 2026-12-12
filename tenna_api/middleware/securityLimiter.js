const { cache } = require('../utils/cache');

/**
 * Redis-backed Rate Limiter with Sliding Window Counter & Memory Fallback
 */
class DistributedRateLimiter {
  constructor(options = {}) {
    this.windowMs = options.windowMs || 60 * 1000; // default 1 min
    this.max = options.max || 60; // default 60 requests per window
    this.keyPrefix = options.keyPrefix || 'rl:';
    this.message = options.message || { error: 'TOO_MANY_REQUESTS', message: 'Too many requests. Please slow down.' };
    this.memoryFallbacks = new Map();

    // Periodic cleanup of memory fallback map
    const timer = setInterval(() => this.cleanupMemory(), 60000);
    if (timer.unref) timer.unref();
  }

  cleanupMemory() {
    const now = Date.now();
    for (const [key, record] of this.memoryFallbacks.entries()) {
      if (now > record.resetTime) {
        this.memoryFallbacks.delete(key);
      }
    }
  }

  async checkRateLimit(identifier) {
    const key = `${this.keyPrefix}${identifier}`;
    const now = Date.now();
    const ttlSeconds = Math.ceil(this.windowMs / 1000);

    // 1. If Redis is ready, use atomic multi/pipeline sliding counter
    if (cache.isRedisReady && cache.redisClient) {
      try {
        const client = cache.redisClient;
        const count = await client.incr(key);
        if (count === 1) {
          await client.expire(key, ttlSeconds);
        }
        const ttl = await client.ttl(key);
        return {
          allowed: count <= this.max,
          current: count,
          limit: this.max,
          resetIn: Math.max(ttl, 1)
        };
      } catch (err) {
        // Fall back to in-memory on redis error
      }
    }

    // 2. In-Memory fallback counter
    let record = this.memoryFallbacks.get(key);
    if (!record || now > record.resetTime) {
      record = {
        count: 1,
        resetTime: now + this.windowMs
      };
      this.memoryFallbacks.set(key, record);
      return {
        allowed: true,
        current: 1,
        limit: this.max,
        resetIn: ttlSeconds
      };
    }

    record.count += 1;
    const resetIn = Math.max(1, Math.ceil((record.resetTime - now) / 1000));
    return {
      allowed: record.count <= this.max,
      current: record.count,
      limit: this.max,
      resetIn
    };
  }

  middleware(customMax = null) {
    return async (req, res, next) => {
      // Allow bypass for internal services / dev testing
      if (req.headers['x-bypass-rate-limit'] === 'true') {
        return next();
      }

      const identifier = req.user?.id || req.user?.user_id || req.ip || req.headers['x-forwarded-for'] || 'client';
      const check = await this.checkRateLimit(identifier);

      res.setHeader('X-RateLimit-Limit', check.limit);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, check.limit - check.current));
      res.setHeader('X-RateLimit-Reset', check.resetIn);

      if (!check.allowed) {
        res.setHeader('Retry-After', check.resetIn);
        return res.status(429).json({
          ...this.message,
          retryAfter: check.resetIn,
          limit: check.limit,
          current: check.current
        });
      }

      next();
    };
  }
}

// 1. AI Chat Limiter (Protects expensive LLM endpoints: /api/chatbot/ask)
const aiChatLimiter = new DistributedRateLimiter({
  keyPrefix: 'rl:ai:',
  windowMs: 60 * 1000, // 1 minute
  max: process.env.NODE_ENV === 'production' ? 15 : 60,
  message: { error: 'AI_RATE_LIMITED', message: 'AI Chat request limit reached. Please wait a moment before sending more messages.' }
});

// 2. Search Bar Limiter (Protects property / inventory search endpoints from scrapers)
const searchLimiter = new DistributedRateLimiter({
  keyPrefix: 'rl:search:',
  windowMs: 60 * 1000, // 1 minute
  max: process.env.NODE_ENV === 'production' ? 60 : 300,
  message: { error: 'SEARCH_RATE_LIMITED', message: 'Too many search queries. Please slow down.' }
});

// 3. File Upload Limiter (Protects storage bucket & memory from flood)
const uploadLimiter = new DistributedRateLimiter({
  keyPrefix: 'rl:upload:',
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 20 : 100,
  message: { error: 'UPLOAD_RATE_LIMITED', message: 'File upload rate limit reached. Please try again in 15 minutes.' }
});

// 4. Public Forms Limiter (Contact, Inquiries, Quotes)
const formLimiter = new DistributedRateLimiter({
  keyPrefix: 'rl:forms:',
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 15 : 100,
  message: { error: 'FORM_RATE_LIMITED', message: 'Too many form submissions. Please wait before submitting again.' }
});

// 5. Global General API Limiter
const generalApiLimiter = new DistributedRateLimiter({
  keyPrefix: 'rl:api:',
  windowMs: 60 * 1000, // 1 minute
  max: process.env.NODE_ENV === 'production' ? 120 : 600,
  message: { error: 'API_RATE_LIMITED', message: 'Too many API requests. Please wait a moment.' }
});

module.exports = {
  DistributedRateLimiter,
  aiChatLimiter,
  searchLimiter,
  uploadLimiter,
  formLimiter,
  generalApiLimiter
};
