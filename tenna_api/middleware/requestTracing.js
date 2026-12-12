const { AsyncLocalStorage } = require('async_hooks');
const { v4: uuidv4 } = require('uuid');

// Global AsyncLocalStorage store for request tracing context
const asyncLocalStorage = new AsyncLocalStorage();

/**
 * Request Tracing & Correlation Middleware
 * Injects a unique x-request-id, propagates distributed context across async boundaries,
 * and records response latency.
 */
const requestTracingMiddleware = (req, res, next) => {
  // Use existing client-supplied request ID or generate a new trace ID
  const incomingId = req.headers['x-request-id'] || req.headers['x-correlation-id'];
  const requestId = incomingId ? String(incomingId).slice(0, 64) : `req_${Date.now()}_${uuidv4().slice(0, 8)}`;

  // Attach to Express request and response headers
  req.id = requestId;
  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);

  const startTime = process.hrtime.bigint();

  const context = {
    requestId,
    ip: req.ip || req.connection?.remoteAddress,
    method: req.method,
    url: req.originalUrl || req.url,
    userId: null,
    companyId: null,
    startTime
  };

  res.on('finish', () => {
    const endTime = process.hrtime.bigint();
    const durationMs = Number(endTime - startTime) / 1e6;

    // Optional trace logging for API requests
    const isStatic = req.url.startsWith('/uploads') || req.url.startsWith('/favicon');
    if (!isStatic && process.env.NODE_ENV !== 'test') {
      const logger = require('../utils/logger');
      const statusColor = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
      logger[statusColor](`[HTTP] ${req.method} ${req.originalUrl || req.url} ${res.statusCode} (${durationMs.toFixed(2)}ms) [${requestId}]`);
    }
  });

  asyncLocalStorage.run(context, () => {
    next();
  });
};

/**
 * Retrieve current request context from any function in the async execution path
 */
const getRequestContext = () => {
  return asyncLocalStorage.getStore() || null;
};

/**
 * Enrich request context when user is authenticated
 */
const setRequestContextUser = (userId, companyId = null) => {
  const store = asyncLocalStorage.getStore();
  if (store) {
    store.userId = userId;
    if (companyId) store.companyId = companyId;
  }
};

module.exports = {
  requestTracingMiddleware,
  getRequestContext,
  setRequestContextUser,
  asyncLocalStorage
};
