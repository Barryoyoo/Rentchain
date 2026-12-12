const logger = require('./logger');

/**
 * Production Circuit Breaker Pattern
 * Protects the system against cascading failures and slow responses from external services
 * (Safaricom Daraja, Africa's Talking SMS, external SMTP gateways).
 */
class CircuitBreaker {
  constructor(name, options = {}) {
    this.name = name;
    this.failureThreshold = options.failureThreshold || 5;
    this.resetTimeout = options.resetTimeout || 30000; // 30 seconds
    this.callTimeout = options.callTimeout || 6000;      // 6 seconds per call

    this.state = 'CLOSED'; // 'CLOSED' | 'OPEN' | 'HALF_OPEN'
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = null;
    this.nextAttempt = Date.now();
  }

  async execute(action, fallback = null) {
    if (this.state === 'OPEN') {
      if (Date.now() > this.nextAttempt) {
        this.state = 'HALF_OPEN';
        logger.info(`[CircuitBreaker:${this.name}] Testing canary request in HALF_OPEN state...`);
      } else {
        const remainingSec = Math.ceil((this.nextAttempt - Date.now()) / 1000);
        logger.warn(`[CircuitBreaker:${this.name}] Request fast-failed: Circuit is OPEN (retry in ${remainingSec}s)`);
        if (typeof fallback === 'function') {
          return await fallback(new Error(`Circuit ${this.name} is OPEN`));
        }
        throw new Error(`External service ${this.name} is temporarily degraded. Please try again shortly.`);
      }
    }

    try {
      // Enforce strict call timeout
      const result = await Promise.race([
        action(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error(`Request to ${this.name} timed out after ${this.callTimeout}ms`)), this.callTimeout)
        )
      ]);

      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure(err);
      if (typeof fallback === 'function') {
        return await fallback(err);
      }
      throw err;
    }
  }

  onSuccess() {
    this.failureCount = 0;
    if (this.state === 'HALF_OPEN') {
      this.successCount++;
      if (this.successCount >= 2) {
        this.state = 'CLOSED';
        this.successCount = 0;
        logger.info(`[CircuitBreaker:${this.name}] Service recovered. Circuit moved to CLOSED state.`);
      }
    }
  }

  onFailure(err) {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    logger.error(`[CircuitBreaker:${this.name}] Failure #${this.failureCount}: ${err.message}`);

    if (this.state === 'HALF_OPEN' || this.failureCount >= this.failureThreshold) {
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.resetTimeout;
      logger.error(`[CircuitBreaker:${this.name}] Threshold breached (${this.failureCount} failures). Circuit tripped to OPEN for ${this.resetTimeout / 1000}s.`);
    }
  }

  getStatus() {
    return {
      name: this.name,
      state: this.state,
      failures: this.failureCount,
      last_failure: this.lastFailureTime ? new Date(this.lastFailureTime).toISOString() : null,
      cooldown_remaining_sec: this.state === 'OPEN' ? Math.max(0, Math.ceil((this.nextAttempt - Date.now()) / 1000)) : 0
    };
  }
}

// Pre-configured circuit breakers for external systems
const mpesaBreaker = new CircuitBreaker('Safaricom_Daraja', { failureThreshold: 5, resetTimeout: 30000, callTimeout: 8000 });
const smsBreaker = new CircuitBreaker('AfricasTalking_SMS', { failureThreshold: 5, resetTimeout: 30000, callTimeout: 5000 });
const emailBreaker = new CircuitBreaker('SMTP_Email', { failureThreshold: 4, resetTimeout: 30000, callTimeout: 7000 });

module.exports = {
  CircuitBreaker,
  mpesaBreaker,
  smsBreaker,
  emailBreaker
};
