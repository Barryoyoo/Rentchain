/**
 * Tenna Kenya - Prometheus / OpenMetrics Telemetry Engine
 * Provides production-grade metrics, SLO tracking, and Prometheus exposition
 */

const HISTOGRAM_BUCKETS = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]; // in seconds

class MetricsRegistry {
  constructor() {
    this.httpRequestsTotal = new Map(); // key: "method|route|status" -> count
    this.httpDurationBuckets = new Map(); // key: "method|route|le" -> count
    this.httpDurationSum = new Map(); // key: "method|route" -> sum in seconds
    this.httpDurationCount = new Map(); // key: "method|route" -> count
    this.activeRequests = 0;
    this.cacheHits = 0;
    this.cacheMisses = 0;
    this.latencies = []; // rolling 1000 requests for quick P95 calculation
  }

  // Normalize route to avoid high-cardinality label explosion (e.g. /properties/prop_abc123 -> /properties/:id)
  normalizeRoute(url) {
    if (!url) return 'unknown';
    const pathOnly = url.split('?')[0];
    return pathOnly
      .replace(/\/prop_[a-zA-Z0-9_-]+/g, '/:property_id')
      .replace(/\/tnt_[a-zA-Z0-9_-]+/g, '/:tenant_id')
      .replace(/\/txn_[a-zA-Z0-9_-]+/g, '/:transaction_id')
      .replace(/\/bkg_[a-zA-Z0-9_-]+/g, '/:booking_id')
      .replace(/\/job_[a-zA-Z0-9_-]+/g, '/:job_id')
      .replace(/\/usr_[a-zA-Z0-9_-]+/g, '/:user_id')
      .replace(/\/comp_[a-zA-Z0-9_-]+/g, '/:company_id')
      .replace(/\/[0-9a-fA-F]{24}/g, '/:mongo_id'); // MongoDB ObjectIDs
  }

  recordHttpRequest(method, route, statusCode, durationSeconds) {
    const normRoute = this.normalizeRoute(route);
    const key = `${method}|${normRoute}|${statusCode}`;
    this.httpRequestsTotal.set(key, (this.httpRequestsTotal.get(key) || 0) + 1);

    // Duration sum and count
    const routeKey = `${method}|${normRoute}`;
    this.httpDurationSum.set(routeKey, (this.httpDurationSum.get(routeKey) || 0) + durationSeconds);
    this.httpDurationCount.set(routeKey, (this.httpDurationCount.get(routeKey) || 0) + 1);

    // Histogram buckets
    for (const le of HISTOGRAM_BUCKETS) {
      if (durationSeconds <= le) {
        const bucketKey = `${method}|${normRoute}|${le}`;
        this.httpDurationBuckets.set(bucketKey, (this.httpDurationBuckets.get(bucketKey) || 0) + 1);
      }
    }

    // Rolling latency window for SLO calculation (keep last 1000)
    this.latencies.push(durationSeconds);
    if (this.latencies.length > 1000) {
      this.latencies.shift();
    }
  }

  recordCacheHit() {
    this.cacheHits++;
  }

  recordCacheMiss() {
    this.cacheMisses++;
  }

  getP95LatencyMs() {
    if (this.latencies.length === 0) return 0;
    const sorted = [...this.latencies].sort((a, b) => a - b);
    const p95Index = Math.floor(sorted.length * 0.95);
    return (sorted[p95Index] * 1000).toFixed(2);
  }

  getErrorRatePercent() {
    let total = 0;
    let errors = 0;
    for (const [key, count] of this.httpRequestsTotal.entries()) {
      const status = parseInt(key.split('|')[2]) || 200;
      total += count;
      if (status >= 500) errors += count;
    }
    return total === 0 ? 0 : ((errors / total) * 100).toFixed(2);
  }

  generatePrometheusMetrics() {
    const lines = [];

    lines.push('# HELP tenna_http_requests_total Total number of HTTP requests processed');
    lines.push('# TYPE tenna_http_requests_total counter');
    for (const [key, count] of this.httpRequestsTotal.entries()) {
      const [method, route, status] = key.split('|');
      lines.push(`tenna_http_requests_total{method="${method}",route="${route}",status="${status}"} ${count}`);
    }

    lines.push('\n# HELP tenna_http_request_duration_seconds HTTP request latencies in seconds');
    lines.push('# TYPE tenna_http_request_duration_seconds histogram');
    for (const [routeKey, sum] of this.httpDurationSum.entries()) {
      const [method, route] = routeKey.split('|');
      let cumulative = 0;
      for (const le of HISTOGRAM_BUCKETS) {
        const count = this.httpDurationBuckets.get(`${method}|${route}|${le}`) || 0;
        cumulative = count;
        lines.push(`tenna_http_request_duration_seconds_bucket{method="${method}",route="${route}",le="${le}"} ${cumulative}`);
      }
      lines.push(`tenna_http_request_duration_seconds_bucket{method="${method}",route="${route}",le="+Inf"} ${this.httpDurationCount.get(routeKey)}`);
      lines.push(`tenna_http_request_duration_seconds_sum{method="${method}",route="${route}"} ${sum.toFixed(6)}`);
      lines.push(`tenna_http_request_duration_seconds_count{method="${method}",route="${route}"} ${this.httpDurationCount.get(routeKey)}`);
    }

    lines.push('\n# HELP tenna_active_requests Currently active in-flight HTTP requests');
    lines.push('# TYPE tenna_active_requests gauge');
    lines.push(`tenna_active_requests ${this.activeRequests}`);

    lines.push('\n# HELP tenna_cache_hits_total Total count of cache hits');
    lines.push('# TYPE tenna_cache_hits_total counter');
    lines.push(`tenna_cache_hits_total ${this.cacheHits}`);

    lines.push('\n# HELP tenna_cache_misses_total Total count of cache misses');
    lines.push('# TYPE tenna_cache_misses_total counter');
    lines.push(`tenna_cache_misses_total ${this.cacheMisses}`);

    // Circuit Breakers
    try {
      const { mpesaBreaker, smsBreaker, emailBreaker } = require('./circuitBreaker');
      lines.push('\n# HELP tenna_circuit_breaker_state Current state of circuit breaker (1 for active state, 0 otherwise)');
      lines.push('# TYPE tenna_circuit_breaker_state gauge');
      [mpesaBreaker, smsBreaker, emailBreaker].forEach(cb => {
        lines.push(`tenna_circuit_breaker_state{name="${cb.name}",state="CLOSED"} ${cb.state === 'CLOSED' ? 1 : 0}`);
        lines.push(`tenna_circuit_breaker_state{name="${cb.name}",state="OPEN"} ${cb.state === 'OPEN' ? 1 : 0}`);
        lines.push(`tenna_circuit_breaker_state{name="${cb.name}",state="HALF_OPEN"} ${cb.state === 'HALF_OPEN' ? 1 : 0}`);
      });
    } catch {}

    // Work Queue
    try {
      const { workQueue } = require('./queue');
      const stats = workQueue.getStats();
      lines.push('\n# HELP tenna_queue_jobs_pending Number of jobs waiting in background work queue');
      lines.push('# TYPE tenna_queue_jobs_pending gauge');
      lines.push(`tenna_queue_jobs_pending ${stats.pending}`);

      lines.push('\n# HELP tenna_queue_jobs_running Number of jobs currently being executed');
      lines.push('# TYPE tenna_queue_jobs_running gauge');
      lines.push(`tenna_queue_jobs_running ${stats.running}`);

      lines.push('\n# HELP tenna_queue_jobs_completed_total Number of background jobs successfully completed');
      lines.push('# TYPE tenna_queue_jobs_completed_total counter');
      lines.push(`tenna_queue_jobs_completed_total ${stats.completed_total}`);

      lines.push('\n# HELP tenna_queue_jobs_failed_total Number of background jobs failed');
      lines.push('# TYPE tenna_queue_jobs_failed_total counter');
      lines.push(`tenna_queue_jobs_failed_total ${stats.failed_total}`);
    } catch {}

    // Process & Memory Metrics
    const mem = process.memoryUsage();
    lines.push('\n# HELP process_resident_memory_bytes Resident memory size in bytes');
    lines.push('# TYPE process_resident_memory_bytes gauge');
    lines.push(`process_resident_memory_bytes ${mem.rss}`);

    lines.push('\n# HELP nodejs_heap_used_bytes Process heap memory used in bytes');
    lines.push('# TYPE nodejs_heap_used_bytes gauge');
    lines.push(`nodejs_heap_used_bytes ${mem.heapUsed}`);

    lines.push('\n# HELP process_uptime_seconds The seconds elapsed since Node started');
    lines.push('# TYPE process_uptime_seconds gauge');
    lines.push(`process_uptime_seconds ${Math.floor(process.uptime())}`);

    return lines.join('\n') + '\n';
  }
}

const metrics = new MetricsRegistry();

const metricsMiddleware = (req, res, next) => {
  // Ignore static assets to prevent metric bloat
  if (req.url.startsWith('/uploads') || req.url.startsWith('/favicon')) {
    return next();
  }

  metrics.activeRequests++;
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    metrics.activeRequests = Math.max(0, metrics.activeRequests - 1);
    const end = process.hrtime.bigint();
    const durationSec = Number(end - start) / 1e9;
    metrics.recordHttpRequest(req.method, req.originalUrl || req.url, res.statusCode, durationSec);
  });

  next();
};

module.exports = {
  metrics,
  metricsMiddleware
};
