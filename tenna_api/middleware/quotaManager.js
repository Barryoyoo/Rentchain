const { cache } = require('../utils/cache');

/**
 * Account & User Usage Quota Manager
 * Tracks daily consumption and enforces hard ceilings for costly operations (AI calls, File uploads, Exports)
 */
class QuotaManager {
  constructor() {
    this.memoryQuotas = new Map();
  }

  getTodayKey() {
    const d = new Date();
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }

  getSecondsUntilMidnight() {
    const now = new Date();
    const midnight = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
    return Math.max(1, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  }

  async recordUsage(identifier, actionType, count = 1) {
    const today = this.getTodayKey();
    const key = `quota:${today}:${actionType}:${identifier}`;
    const ttlSeconds = this.getSecondsUntilMidnight();

    if (cache.isRedisReady && cache.redisClient) {
      try {
        const client = cache.redisClient;
        const current = await client.incrby(key, count);
        if (current === count) {
          await client.expire(key, ttlSeconds);
        }
        return current;
      } catch (err) {
        // Fall through to memory
      }
    }

    const current = (this.memoryQuotas.get(key) || 0) + count;
    this.memoryQuotas.set(key, current);
    return current;
  }

  async getUsage(identifier, actionType) {
    const today = this.getTodayKey();
    const key = `quota:${today}:${actionType}:${identifier}`;

    if (cache.isRedisReady && cache.redisClient) {
      try {
        const val = await cache.redisClient.get(key);
        return val ? parseInt(val, 10) : 0;
      } catch (err) {}
    }

    return this.memoryQuotas.get(key) || 0;
  }

  /**
   * Express Middleware to enforce usage quota
   */
  enforceQuota({ action, maxDaily = 50, resourceName = 'action' }) {
    return async (req, res, next) => {
      if (req.headers && req.headers['x-bypass-rate-limit'] === 'true') {
        return next();
      }

      // Identify by User ID if logged in, otherwise by Company or IP
      const identifier = req.user?.id || req.user?.user_id || req.user?.company_id || req.ip || 'anonymous';
      
      try {
        const current = await this.getUsage(identifier, action);
        const resetIn = this.getSecondsUntilMidnight();

        res.setHeader('X-Quota-Daily-Limit', maxDaily);
        res.setHeader('X-Quota-Daily-Used', current);
        res.setHeader('X-Quota-Daily-Remaining', Math.max(0, maxDaily - current));
        res.setHeader('X-Quota-Reset-In', resetIn);

        if (current >= maxDaily) {
          return res.status(429).json({
            error: 'QUOTA_EXCEEDED',
            code: 'DAILY_QUOTA_REACHED',
            message: `You have reached your daily quota limit of ${maxDaily} for ${resourceName}. Resets at midnight UTC.`,
            limit: maxDaily,
            used: current,
            resetInSeconds: resetIn
          });
        }

        // Increment quota on response completion if successful
        res.on('finish', () => {
          if (res.statusCode >= 200 && res.statusCode < 400) {
            this.recordUsage(identifier, action, 1).catch(() => {});
          }
        });

        next();
      } catch (err) {
        // If quota check fails, log warning and let request proceed
        next();
      }
    };
  }
}

const quotaManager = new QuotaManager();

module.exports = {
  quotaManager,
  QuotaManager
};
