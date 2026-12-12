const { cache } = require('./cache');

/**
 * Third-Party API Cost Controller & Abuse Detection System
 * Tracks spend across OpenAI/LLM, Africa's Talking (SMS), and Safaricom Daraja STK push
 * Enforces hard daily spend limits and alerts when approaching threshold
 */
class CostController {
  constructor() {
    this.memorySpend = new Map();
    this.abuseLogs = [];
    // Default Daily Spend Limit: $25.00 USD (KES 3,250)
    this.dailySpendLimitUSD = parseFloat(process.env.DAILY_API_SPEND_LIMIT_USD || '25.00');
    this.alertThresholdPercent = 80; // Alert at 80% of budget
  }

  getTodayKey() {
    const d = new Date();
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }

  /**
   * Record third-party API spend in USD
   * @param {string} provider - 'openai' | 'africas_talking' | 'daraja'
   * @param {number} costUSD - Estimated cost in USD
   * @param {object} meta - Caller metadata (ip, userId, action)
   */
  async recordSpend(provider, costUSD, meta = {}) {
    const today = this.getTodayKey();
    const key = `spend:${today}:${provider}`;
    const totalKey = `spend:${today}:total`;

    let currentTotal = 0;

    if (cache.isRedisReady && cache.redisClient) {
      try {
        const client = cache.redisClient;
        await client.incrbyfloat(key, costUSD);
        currentTotal = parseFloat(await client.incrbyfloat(totalKey, costUSD));
        await client.expire(key, 86400 * 2);
        await client.expire(totalKey, 86400 * 2);
      } catch (e) {
        // Fall back to memory
      }
    }

    if (currentTotal === 0) {
      const prev = this.memorySpend.get(totalKey) || 0;
      currentTotal = prev + costUSD;
      this.memorySpend.set(totalKey, currentTotal);
      this.memorySpend.set(key, (this.memorySpend.get(key) || 0) + costUSD);
    }

    // Check budget alert threshold
    const spendPercent = (currentTotal / this.dailySpendLimitUSD) * 100;
    if (spendPercent >= this.alertThresholdPercent && spendPercent < 100) {
      console.warn(`[CostController Alert] Daily API spend is at ${spendPercent.toFixed(1)}% ($${currentTotal.toFixed(2)} / $${this.dailySpendLimitUSD})`);
    } else if (spendPercent >= 100) {
      console.error(`[CostController CRITICAL] Daily API spend limit breached ($${currentTotal.toFixed(2)} / $${this.dailySpendLimitUSD})!`);
      this.logAbuse({
        type: 'BUDGET_BREACHED',
        provider,
        cost: costUSD,
        totalSpend: currentTotal,
        meta,
        timestamp: new Date()
      });
    }

    return {
      currentTotal,
      limit: this.dailySpendLimitUSD,
      percent: spendPercent,
      isExceeded: currentTotal >= this.dailySpendLimitUSD
    };
  }

  async checkCanSpend(provider, estimatedCostUSD = 0.01) {
    const today = this.getTodayKey();
    const totalKey = `spend:${today}:total`;
    let currentTotal = 0;

    if (cache.isRedisReady && cache.redisClient) {
      try {
        const val = await cache.redisClient.get(totalKey);
        currentTotal = val ? parseFloat(val) : 0;
      } catch {}
    } else {
      currentTotal = this.memorySpend.get(totalKey) || 0;
    }

    return (currentTotal + estimatedCostUSD) <= this.dailySpendLimitUSD;
  }

  logAbuse(event) {
    this.abuseLogs.unshift({
      id: `abuse_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      ...event,
      timestamp: event.timestamp || new Date()
    });
    // Keep last 100 abuse events
    if (this.abuseLogs.length > 100) {
      this.abuseLogs.pop();
    }
  }

  async getSpendSummary() {
    const today = this.getTodayKey();
    const providers = ['openai', 'africas_talking', 'daraja', 'general'];
    const summary = {};

    let total = 0;
    for (const p of providers) {
      const key = `spend:${today}:${p}`;
      let val = 0;
      if (cache.isRedisReady && cache.redisClient) {
        try {
          const raw = await cache.redisClient.get(key);
          val = raw ? parseFloat(raw) : 0;
        } catch {}
      } else {
        val = this.memorySpend.get(key) || 0;
      }
      summary[p] = parseFloat(val.toFixed(4));
      total += val;
    }

    return {
      date: today,
      totalSpendUSD: parseFloat(total.toFixed(4)),
      dailyLimitUSD: this.dailySpendLimitUSD,
      percentUsed: parseFloat(((total / this.dailySpendLimitUSD) * 100).toFixed(1)),
      breakdown: summary,
      abuseEvents: this.abuseLogs.slice(0, 10)
    };
  }
}

const costController = new CostController();

module.exports = {
  costController,
  CostController
};
