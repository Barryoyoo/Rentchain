/**
 * Tenna Kenya - Chaos Engineering & Resilience Simulator
 * Validates self-healing behavior, circuit breaker tripping, and auto-recovery under failure injection.
 */

const logger = require('./logger');
const { mpesaBreaker, smsBreaker, emailBreaker } = require('./circuitBreaker');
const { pingDB } = require('../db');

class ChaosSimulator {
  constructor() {
    this.simulatedFaults = new Map();
  }

  /**
   * Artificially trip an external gateway circuit breaker to verify client fast-failing
   */
  tripBreaker(breakerName, durationMs = 15000) {
    const breakers = {
      'Safaricom_Daraja': mpesaBreaker,
      'AfricasTalking_SMS': smsBreaker,
      'SMTP_Email': emailBreaker
    };

    const breaker = breakers[breakerName];
    if (!breaker) {
      throw new Error(`Unknown circuit breaker: ${breakerName}`);
    }

    // Force trip
    breaker.state = 'OPEN';
    breaker.failureCount = breaker.failureThreshold;
    breaker.nextAttempt = Date.now() + durationMs;
    breaker.lastFailureTime = Date.now();

    logger.warn(`[ChaosSimulator] Fault injected: Tripped breaker '${breakerName}' to OPEN for ${durationMs}ms`);

    return {
      breaker: breakerName,
      state: 'OPEN',
      cooldown_ms: durationMs,
      recovers_at: new Date(breaker.nextAttempt).toISOString()
    };
  }

  /**
   * Reset an artificially tripped breaker back to CLOSED
   */
  resetBreaker(breakerName) {
    const breakers = {
      'Safaricom_Daraja': mpesaBreaker,
      'AfricasTalking_SMS': smsBreaker,
      'SMTP_Email': emailBreaker
    };

    const breaker = breakers[breakerName];
    if (!breaker) throw new Error(`Unknown breaker: ${breakerName}`);

    breaker.state = 'CLOSED';
    breaker.failureCount = 0;
    breaker.nextAttempt = Date.now();
    logger.info(`[ChaosSimulator] Breaker '${breakerName}' restored to CLOSED state.`);

    return { breaker: breakerName, state: 'CLOSED' };
  }

  /**
   * Run end-to-end self-healing diagnostic
   */
  async runHealthDiagnostic() {
    const dbPing = await pingDB();

    return {
      timestamp: new Date().toISOString(),
      database_connectivity: {
        healthy: dbPing.ok,
        latency_ms: dbPing.latency_ms || null,
        error: dbPing.error || null
      },
      circuit_breakers: {
        mpesa: mpesaBreaker.getStatus(),
        sms: smsBreaker.getStatus(),
        email: emailBreaker.getStatus()
      },
      resilience_passed: dbPing.ok && mpesaBreaker.state !== 'OPEN'
    };
  }
}

const chaos = new ChaosSimulator();

module.exports = {
  chaos,
  ChaosSimulator
};
