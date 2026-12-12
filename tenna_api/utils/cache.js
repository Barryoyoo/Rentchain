const Redis = require('ioredis');

class CacheManager {
  constructor() {
    this.memoryCache = new Map();
    this.redisClient = null;
    this.isRedisReady = false;

    if (process.env.REDIS_URL) {
      try {
        this.redisClient = new Redis(process.env.REDIS_URL, {
          maxRetriesPerRequest: 1,
          connectTimeout: 2000,
          lazyConnect: true
        });

        this.redisClient.connect().then(() => {
          this.isRedisReady = true;
          console.log('[Cache] Redis Cache Layer Connected');
        }).catch(() => {
          console.log('[Cache] Redis unavailable, using In-Memory LRU Cache fallback');
        });
      } catch (e) {
        console.log('[Cache] Redis init error, using In-Memory LRU Cache fallback');
      }
    } else {
      console.log('[Cache] In-Memory Cache Active (TTL-aware)');
    }

    // Periodic memory cache cleanup every 60s
    const cleanupTimer = setInterval(() => this.pruneMemoryCache(), 60000);
    if (cleanupTimer.unref) cleanupTimer.unref();
  }

  pruneMemoryCache() {
    const now = Date.now();
    for (const [key, item] of this.memoryCache.entries()) {
      if (item.expiry && item.expiry < now) {
        this.memoryCache.delete(key);
      }
    }
  }

  async get(key) {
    let result = null;
    if (this.isRedisReady && this.redisClient) {
      try {
        const val = await this.redisClient.get(key);
        if (val) result = JSON.parse(val);
      } catch {
        // fallback to memory
      }
    }

    if (!result) {
      const item = this.memoryCache.get(key);
      if (item) {
        if (item.expiry && item.expiry < Date.now()) {
          this.memoryCache.delete(key);
        } else {
          result = item.data;
        }
      }
    }

    try {
      const { metrics } = require('./metrics');
      if (result !== null && result !== undefined) {
        metrics.recordCacheHit();
      } else {
        metrics.recordCacheMiss();
      }
    } catch {}

    return result;
  }

  async set(key, data, ttlSeconds = 300) {
    if (this.isRedisReady && this.redisClient) {
      try {
        await this.redisClient.set(key, JSON.stringify(data), 'EX', ttlSeconds);
        return;
      } catch {
        // fallback to memory
      }
    }

    this.memoryCache.set(key, {
      data,
      expiry: Date.now() + (ttlSeconds * 1000)
    });
  }

  async del(key) {
    if (this.isRedisReady && this.redisClient) {
      try {
        await this.redisClient.del(key);
      } catch {}
    }
    this.memoryCache.delete(key);
  }

  async invalidatePrefix(prefix) {
    if (this.isRedisReady && this.redisClient) {
      try {
        const keys = await this.redisClient.keys(`${prefix}*`);
        if (keys.length > 0) {
          await this.redisClient.del(...keys);
        }
      } catch {}
    }

    for (const key of this.memoryCache.keys()) {
      if (key.startsWith(prefix)) {
        this.memoryCache.delete(key);
      }
    }
  }
}

const cache = new CacheManager();

// Express Cache Middleware
const cacheMiddleware = (ttlSeconds = 120, keyPrefix = 'rc_route:') => async (req, res, next) => {
  // Only cache GET requests
  if (req.method !== 'GET') return next();

  const cacheKey = `${keyPrefix}${req.originalUrl || req.url}`;
  try {
    const cachedData = await cache.get(cacheKey);
    if (cachedData) {
      res.setHeader('X-Cache', 'HIT');
      return res.json(cachedData);
    }
  } catch {}

  res.setHeader('X-Cache', 'MISS');
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    // Only cache successful 200 responses
    if (res.statusCode >= 200 && res.statusCode < 300) {
      cache.set(cacheKey, body, ttlSeconds).catch(() => {});
    }
    return originalJson(body);
  };
  next();
};

module.exports = {
  cache,
  cacheMiddleware
};
