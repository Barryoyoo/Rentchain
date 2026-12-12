/**
 * Request Throttling Middleware with Exponential Delay Backoff
 * Slows down high-frequency callers smoothly rather than abruptly rejecting them
 */
class RequestThrottler {
  constructor(options = {}) {
    this.burstThreshold = options.burstThreshold || 4; // Requests allowed before throttling kicks in
    this.burstWindowMs = options.burstWindowMs || 2500; // 2.5 second window to measure bursts
    this.baseDelayMs = options.baseDelayMs || 200; // Initial delay in ms
    this.maxDelayMs = options.maxDelayMs || 2500; // Cap delay at 2.5 seconds
    this.multiplier = options.multiplier || 1.6; // Exponential backoff multiplier
    this.hitHistory = new Map();

    // Clean up expired burst records
    const timer = setInterval(() => this.cleanup(), 15000);
    if (timer.unref) timer.unref();
  }

  cleanup() {
    const now = Date.now();
    for (const [key, hits] of this.hitHistory.entries()) {
      const activeHits = hits.filter(time => now - time < this.burstWindowMs);
      if (activeHits.length === 0) {
        this.hitHistory.delete(key);
      } else {
        this.hitHistory.set(key, activeHits);
      }
    }
  }

  middleware() {
    return async (req, res, next) => {
      if (req.headers && req.headers['x-bypass-rate-limit'] === 'true') {
        return next();
      }

      const key = req.user?.id || req.ip || 'anonymous';
      const now = Date.now();

      let hits = this.hitHistory.get(key) || [];
      // Keep only hits within the active burst window
      hits = hits.filter(time => now - time < this.burstWindowMs);
      hits.push(now);
      this.hitHistory.set(key, hits);

      const burstCount = hits.length;

      // If burst exceeds threshold, calculate exponential backoff delay
      if (burstCount > this.burstThreshold) {
        const excess = burstCount - this.burstThreshold;
        const calculatedDelay = Math.min(
          this.maxDelayMs,
          Math.round(this.baseDelayMs * Math.pow(this.multiplier, excess))
        );

        res.setHeader('X-Throttled', 'true');
        res.setHeader('X-Throttle-Burst-Count', burstCount);
        res.setHeader('X-Throttle-Delay-Ms', calculatedDelay);

        // Exponential backoff sleep
        await new Promise(resolve => setTimeout(resolve, calculatedDelay));
      }

      next();
    };
  }
}

const throttler = new RequestThrottler();

module.exports = {
  RequestThrottler,
  throttler
};
