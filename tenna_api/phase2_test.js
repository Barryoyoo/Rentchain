const assert = require('assert');
const { connectDB, db, getClient } = require('./db');
const { CircuitBreaker, mpesaBreaker, smsBreaker, emailBreaker } = require('./utils/circuitBreaker');
const { AsyncWorkQueue, workQueue } = require('./utils/queue');
const { cache } = require('./utils/cache');

const c = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  reset: '\x1b[0m'
};

async function runPhase2Tests() {
  console.log(`${c.cyan}====================================================${c.reset}`);
  console.log(`${c.cyan}  TENNA KENYA - PHASE 2 RESILIENCE & QUEUE TESTS    ${c.reset}`);
  console.log(`${c.cyan}====================================================${c.reset}\n`);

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
  console.log(`${c.yellow}[DB] Connected to MongoDB for verification${c.reset}\n`);

  // ── Circuit Breaker Tests ───────────────────────────────────
  console.log(`${c.cyan}--- 1. Circuit Breaker Resilience ---${c.reset}`);

  await check('CircuitBreaker starts in CLOSED state', async () => {
    const cb = new CircuitBreaker('TestBreaker_1', { failureThreshold: 3, resetTimeout: 1000 });
    assert.strictEqual(cb.state, 'CLOSED');
    const result = await cb.execute(async () => 'OK');
    assert.strictEqual(result, 'OK');
  });

  await check('CircuitBreaker trips to OPEN after threshold failures', async () => {
    const cb = new CircuitBreaker('TestBreaker_2', { failureThreshold: 2, resetTimeout: 500, callTimeout: 500 });
    let failAttempts = 0;

    for (let i = 0; i < 2; i++) {
      try {
        await cb.execute(async () => {
          throw new Error('Simulated gateway fault');
        });
      } catch {
        failAttempts++;
      }
    }

    assert.strictEqual(failAttempts, 2);
    assert.strictEqual(cb.state, 'OPEN');

    // Next call should fast-fail without calling action
    let fastFailed = false;
    try {
      await cb.execute(async () => 'SHOULD_NOT_EXECUTE');
    } catch (err) {
      if (err.message.includes('temporarily degraded') || err.message.includes('OPEN')) {
        fastFailed = true;
      }
    }
    assert.strictEqual(fastFailed, true, 'Call should fast-fail when circuit is OPEN');
  });

  await check('Production Circuit Breakers are correctly configured', async () => {
    assert(mpesaBreaker instanceof CircuitBreaker, 'mpesaBreaker should be CircuitBreaker');
    assert(smsBreaker instanceof CircuitBreaker, 'smsBreaker should be CircuitBreaker');
    assert(emailBreaker instanceof CircuitBreaker, 'emailBreaker should be CircuitBreaker');

    const status = mpesaBreaker.getStatus();
    assert.strictEqual(status.name, 'Safaricom_Daraja');
    assert(['CLOSED', 'OPEN', 'HALF_OPEN'].includes(status.state));
  });

  // ── Work Queue & DLQ Tests ─────────────────────────────────
  console.log(`\n${c.cyan}--- 2. Work Queue, Backoff & DLQ ---${c.reset}`);

  await check('Queue dispatches named job and completes successfully', async () => {
    const q = new AsyncWorkQueue(2);
    let handled = false;
    q.registerHandler('test_success_job', async (payload) => {
      assert.strictEqual(payload.data, 'hello');
      handled = true;
    });

    const jobId = q.add('test_success_job', { data: 'hello' });
    assert(jobId.startsWith('job_'));

    // Wait briefly for job completion
    await new Promise(r => setTimeout(r, 200));
    assert.strictEqual(handled, true);
    assert.strictEqual(q.getStats().completed_total, 1);
  });

  await check('Failed job exhausts retries and persists to Dead Letter Queue (DLQ)', async () => {
    const q = new AsyncWorkQueue(2);
    const testErrorMsg = `Simulated permanent SMS delivery fault ${Date.now()}`;
    q.registerHandler('faulty_job', async () => {
      throw new Error(testErrorMsg);
    });

    // maxRetries = 1 so it fails immediately to DLQ
    const jobId = q.add('faulty_job', { phone: '254700000000' }, {}, 1);

    // Wait for retries to exhaust
    await new Promise(r => setTimeout(r, 500));

    // Verify record in dead_letter_jobs collection
    const dlqRecord = await db.collection('dead_letter_jobs').findOne({ job_id: jobId });
    assert(dlqRecord, 'DLQ record should exist in MongoDB');
    assert.strictEqual(dlqRecord.job_name, 'faulty_job');
    assert.strictEqual(dlqRecord.status, 'unresolved');
    assert.strictEqual(dlqRecord.error, testErrorMsg);

    // Test DLQ Replay functionality
    let replayed = false;
    q.registerHandler('faulty_job', async () => {
      replayed = true; // Fixes issue on replay
    });

    const newJobId = await q.retryDlqJob(jobId);
    assert(newJobId, 'New job ID should be returned upon DLQ retry');

    await new Promise(r => setTimeout(r, 300));
    assert.strictEqual(replayed, true, 'Re-queued job should have executed');

    const updatedDlq = await db.collection('dead_letter_jobs').findOne({ job_id: jobId });
    assert.strictEqual(updatedDlq.status, 're-queued');
  });

  // ── Multi-Layer Cache Tests ─────────────────────────────────
  console.log(`\n${c.cyan}--- 3. Multi-Layer Caching & Invalidation ---${c.reset}`);

  await check('Cache sets, retrieves, and invalidates by prefix', async () => {
    const key1 = 'public_prop:list:default:page1';
    const key2 = 'public_prop:single:prop_123:default';
    const keyOther = 'user_session:usr_999';

    await cache.set(key1, { test: 'list' }, 60);
    await cache.set(key2, { test: 'detail' }, 60);
    await cache.set(keyOther, { test: 'session' }, 60);

    const cached1 = await cache.get(key1);
    assert.deepStrictEqual(cached1, { test: 'list' });

    // Invalidate all public property caches
    await cache.invalidatePrefix('public_prop:');

    const afterInvalidation1 = await cache.get(key1);
    const afterInvalidation2 = await cache.get(key2);
    const afterInvalidationOther = await cache.get(keyOther);

    assert.strictEqual(afterInvalidation1, null, 'key1 should be flushed');
    assert.strictEqual(afterInvalidation2, null, 'key2 should be flushed');
    assert.deepStrictEqual(afterInvalidationOther, { test: 'session' }, 'Unrelated key should remain intact');
  });

  // ── Summary ────────────────────────────────────────────────
  console.log(`\n${c.cyan}====================================================${c.reset}`);
  console.log(`  Tests completed: ${c.green}${passed} passed${c.reset}, ${failed > 0 ? c.red : c.green}${failed} failed${c.reset}`);
  console.log(`${c.cyan}====================================================${c.reset}\n`);

  if (getClient()) {
    await getClient().close();
  }

  process.exit(failed === 0 ? 0 : 1);
}

runPhase2Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
