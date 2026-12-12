/**
 * Tenna Kenya - Multi-Tenant Feature Flags Engine
 * Supports runtime feature toggles, canary agency rollouts, and role targeting without deployments.
 */

const { db } = require('../db');
const logger = require('./logger');

const DEFAULT_FLAGS = {
  escrow_protection: {
    description: 'Booking escrow and deposit release protection',
    enabled: true,
    allowed_roles: ['superadmin', 'admin', 'agent', 'tenant', 'guest'],
    allowed_companies: [],
    denied_companies: []
  },
  land_registry_shield: {
    description: 'Ministry of Lands property verification and anti-fraud badges',
    enabled: true,
    allowed_roles: ['superadmin', 'admin', 'agent', 'tenant', 'guest'],
    allowed_companies: [],
    denied_companies: []
  },
  automated_billing_sms: {
    description: 'Automated Africa Talking SMS invoices and rent reminders',
    enabled: true,
    allowed_roles: ['superadmin', 'admin', 'agent'],
    allowed_companies: [],
    denied_companies: []
  },
  ai_tenant_chat: {
    description: 'AI-powered tenant and guest booking concierge',
    enabled: true,
    allowed_roles: ['superadmin', 'admin', 'agent', 'tenant', 'guest'],
    allowed_companies: [],
    denied_companies: []
  },
  advanced_yield_analytics: {
    description: 'Property ROI projections, vacancy loss, and yield forecasting',
    enabled: true,
    allowed_roles: ['superadmin', 'admin', 'agent'],
    allowed_companies: [],
    denied_companies: []
  },
  crypto_escrow_settlement: {
    description: 'Polygon/Ethereum smart-contract rental escrow (Beta)',
    enabled: false,
    allowed_roles: ['superadmin'],
    allowed_companies: [],
    denied_companies: []
  }
};

class FeatureFlagManager {
  constructor() {
    this.cache = new Map();
    this.cacheExpires = 0;
    this.cacheTtlMs = 60000; // 60s cache
  }

  async loadFlags() {
    const now = Date.now();
    if (this.cache.size > 0 && now < this.cacheExpires) {
      return this.cache;
    }

    try {
      if (db) {
        const storedFlags = await db.collection('feature_flags').find({}).toArray();
        const map = new Map();

        // Seed with defaults
        for (const [key, val] of Object.entries(DEFAULT_FLAGS)) {
          map.set(key, { ...val, key });
        }

        // Override with DB values
        for (const f of storedFlags) {
          map.set(f.key, { ...map.get(f.key), ...f });
        }

        this.cache = map;
        this.cacheExpires = now + this.cacheTtlMs;
        return this.cache;
      }
    } catch (err) {
      logger.warn(`[FeatureFlags] DB fetch failed, using in-memory defaults: ${err.message}`);
    }

    // Fallback to in-memory defaults
    const fallbackMap = new Map();
    for (const [key, val] of Object.entries(DEFAULT_FLAGS)) {
      fallbackMap.set(key, { ...val, key });
    }
    return fallbackMap;
  }

  async isEnabled(flagKey, context = {}) {
    const flags = await this.loadFlags();
    const flag = flags.get(flagKey);

    if (!flag) return false;

    // Superadmin has universal access
    if (context.role === 'superadmin') return true;

    // Global toggle check
    if (!flag.enabled) return false;

    // Agency targeting
    if (context.companyId) {
      if (flag.denied_companies && flag.denied_companies.includes(context.companyId)) {
        return false;
      }
      if (flag.allowed_companies && flag.allowed_companies.length > 0) {
        return flag.allowed_companies.includes(context.companyId);
      }
    }

    // Role targeting
    if (context.role && flag.allowed_roles && flag.allowed_roles.length > 0) {
      return flag.allowed_roles.includes(context.role);
    }

    return flag.enabled;
  }

  async evaluateAll(context = {}) {
    const flags = await this.loadFlags();
    const result = {};

    for (const [key] of flags.entries()) {
      result[key] = await this.isEnabled(key, context);
    }

    return result;
  }

  async setFlag(flagKey, updates) {
    if (!db) throw new Error('Database not connected');

    const updateDoc = {
      key: flagKey,
      ...updates,
      updated_at: new Date()
    };

    await db.collection('feature_flags').updateOne(
      { key: flagKey },
      { $set: updateDoc },
      { upsert: true }
    );

    // Invalidate local cache
    this.cacheExpires = 0;
    logger.info(`[FeatureFlags] Flag '${flagKey}' updated`);
    return updateDoc;
  }
}

const featureFlags = new FeatureFlagManager();

module.exports = {
  featureFlags,
  DEFAULT_FLAGS
};
