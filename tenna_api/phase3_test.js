const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { connectDB, db, getClient } = require('./db');
const { metrics, metricsMiddleware } = require('./utils/metrics');
const { requestTracingMiddleware, getRequestContext, asyncLocalStorage } = require('./middleware/requestTracing');
const { featureFlags } = require('./utils/featureFlags');
const { createDatabaseBackup, listBackups, BACKUP_DIR } = require('./utils/backup');

const c = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  reset: '\x1b[0m'
};

async function runPhase3Tests() {
  console.log(`${c.cyan}================================================================${c.reset}`);
  console.log(`${c.cyan}  TENNA KENYA - PHASE 3 OBSERVABILITY, CI/CD & TELEMETRY TESTS  ${c.reset}`);
  console.log(`${c.cyan}================================================================${c.reset}\n`);

  let passed = 0;
  let failed = 0;

  async function check(name, fn) {
    process.stdout.write(`  › ${name} ... `);
    try {
      await fn();
      console.log(`${c.green}✓ PASS${c.reset}`);
      passed++;
    } catch (err) {
      console.log(`${c.red}✗ FAIL: ${err.message}${c.reset}`);
      failed++;
    }
  }

  // 1. Connect DB
  await connectDB();
  console.log(`${c.yellow}[DB] Connected to MongoDB for Phase 3 verification${c.reset}\n`);

  // ── 1. Request Tracing & Correlation Tests ─────────────────────
  console.log(`${c.cyan}--- 1. Distributed Request Tracing (x-request-id) ---${c.reset}`);

  await check('Request tracing middleware generates unique x-request-id', async () => {
    let capturedId = null;
    let headerSent = null;

    const req = { headers: {}, method: 'GET', url: '/api/public/properties' };
    const res = {
      setHeader: (name, val) => {
        if (name.toLowerCase() === 'x-request-id') headerSent = val;
      },
      on: () => {}
    };

    requestTracingMiddleware(req, res, () => {
      capturedId = req.id;
      const ctx = getRequestContext();
      assert(ctx, 'Context should be stored in AsyncLocalStorage');
      assert.strictEqual(ctx.requestId, capturedId);
    });

    assert(capturedId && capturedId.startsWith('req_'), 'Generated ID should start with req_');
    assert.strictEqual(headerSent, capturedId, 'Response header must match generated ID');
  });

  await check('Request tracing propagates client-supplied x-request-id', async () => {
    const customTraceId = 'client_trace_888999';
    let passedContext = null;

    const req = {
      headers: { 'x-request-id': customTraceId },
      method: 'POST',
      url: '/api/tenants/me/pay'
    };
    const res = { setHeader: () => {}, on: () => {} };

    requestTracingMiddleware(req, res, () => {
      passedContext = getRequestContext();
    });

    assert(passedContext, 'Context should exist');
    assert.strictEqual(passedContext.requestId, customTraceId);
  });

  // ── 2. Prometheus Metrics & Telemetry Tests ────────────────────
  console.log(`\n${c.cyan}--- 2. Prometheus & OpenMetrics Exposition Engine ---${c.reset}`);

  await check('Metrics registry records HTTP requests and computes quantiles', async () => {
    metrics.recordHttpRequest('GET', '/api/public/properties', 200, 0.045);
    metrics.recordHttpRequest('GET', '/api/public/properties', 200, 0.035);
    metrics.recordHttpRequest('POST', '/api/tenants/me/pay', 200, 0.120);
    metrics.recordHttpRequest('POST', '/api/tenants/me/pay', 500, 0.250);

    const p95 = parseFloat(metrics.getP95LatencyMs());
    assert(p95 > 0, 'P95 latency should be positive');

    const errorRate = parseFloat(metrics.getErrorRatePercent());
    assert(errorRate > 0, 'Error rate should account for 500 status');
  });

  await check('Generates valid Prometheus text exposition output', async () => {
    const output = metrics.generatePrometheusMetrics();
    assert(output.includes('# HELP tenna_http_requests_total'), 'Must contain requests_total help');
    assert(output.includes('# TYPE tenna_http_requests_total counter'), 'Must contain counter type');
    assert(output.includes('tenna_http_requests_total{method="GET"'), 'Must contain recorded request label');
    assert(output.includes('# HELP tenna_circuit_breaker_state'), 'Must contain circuit breaker metric');
    assert(output.includes('# HELP tenna_queue_jobs_pending'), 'Must contain background queue metric');
    assert(output.includes('process_resident_memory_bytes'), 'Must contain process memory metric');
  });

  // ── 3. Multi-Tenant Feature Flags Tests ────────────────────────
  console.log(`\n${c.cyan}--- 3. Multi-Tenant Feature Flags Engine ---${c.reset}`);

  await check('Feature flag evaluator respects defaults and role boundaries', async () => {
    // Escrow is enabled by default for users
    const escrowActive = await featureFlags.isEnabled('escrow_protection', { role: 'tenant' });
    assert.strictEqual(escrowActive, true);

    // Crypto escrow is disabled for regular users
    const cryptoGuest = await featureFlags.isEnabled('crypto_escrow_settlement', { role: 'tenant' });
    assert.strictEqual(cryptoGuest, false);

    // SuperAdmin has universal override access
    const cryptoSuperAdmin = await featureFlags.isEnabled('crypto_escrow_settlement', { role: 'superadmin' });
    assert.strictEqual(cryptoSuperAdmin, true);
  });

  await check('Feature flag update persists and applies canary company targeting', async () => {
    const canaryCompany = 'comp_canary_test_001';
    await featureFlags.setFlag('crypto_escrow_settlement', {
      enabled: true,
      allowed_companies: [canaryCompany]
    });

    const isEnabledForCanary = await featureFlags.isEnabled('crypto_escrow_settlement', {
      role: 'agent',
      companyId: canaryCompany
    });
    assert.strictEqual(isEnabledForCanary, true, 'Canary company should have feature enabled');

    const isEnabledForOther = await featureFlags.isEnabled('crypto_escrow_settlement', {
      role: 'agent',
      companyId: 'comp_other_standard'
    });
    assert.strictEqual(isEnabledForOther, false, 'Non-canary company should have feature disabled');

    // Clean up test flag
    await featureFlags.setFlag('crypto_escrow_settlement', {
      enabled: false,
      allowed_companies: []
    });
  });

  // ── 4. Automated Database Backup & Disaster Recovery Tests ─────
  console.log(`\n${c.cyan}--- 4. Automated Database Backup & Disaster Recovery ---${c.reset}`);

  await check('Creates verified database snapshot with SHA256 checksum', async () => {
    const backup = await createDatabaseBackup();
    assert(backup.filename.startsWith('tenna_snapshot_'), 'Snapshot filename must match naming convention');
    assert(backup.sha256 && backup.sha256.length === 64, 'SHA256 checksum must be valid 64-char hex');
    assert(fs.existsSync(backup.path), 'Snapshot file must exist on disk');

    const fileContent = JSON.parse(fs.readFileSync(backup.path, 'utf8'));
    assert.strictEqual(fileContent.platform, 'Tenna Kenya');
    assert(fileContent.collections !== undefined, 'Collections map must exist');

    const backupsList = listBackups();
    assert(backupsList.length > 0, 'Backups list should find the new backup');
    const found = backupsList.find(b => b.filename === backup.filename);
    assert(found, 'Created backup must be in list');
    assert.strictEqual(found.sha256, backup.sha256);
  });

  // ── Summary ──────────────────────────────────────────────────
  console.log(`\n${c.cyan}================================================================${c.reset}`);
  console.log(`  Tests completed: ${c.green}${passed} passed${c.reset}, ${failed > 0 ? c.red : c.green}${failed} failed${c.reset}`);
  console.log(`${c.cyan}================================================================${c.reset}\n`);

  if (getClient()) {
    await getClient().close();
  }

  process.exit(failed === 0 ? 0 : 1);
}

runPhase3Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
