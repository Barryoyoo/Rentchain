const assert = require('assert');
const { connectDB, db, readDb, pingDB, getClient } = require('./db');
const { Saga, createBookingCheckoutSaga } = require('./utils/saga');
const { chaos } = require('./utils/chaosSimulator');
const { mpesaBreaker } = require('./utils/circuitBreaker');

const c = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  reset: '\x1b[0m'
};

async function runPhase4Tests() {
  console.log(`${c.cyan}================================================================${c.reset}`);
  console.log(`${c.cyan}  TENNA KENYA - PHASE 4 HIGH CONCURRENCY, SAGAS & RESILIENCE   ${c.reset}`);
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
  console.log(`${c.yellow}[DB] Connected to MongoDB for Phase 4 verification${c.reset}\n`);

  // ── 1. Saga Pattern & Compensating Transactions ─────────────────
  console.log(`${c.cyan}--- 1. Distributed Saga Pattern & Rollback Orchestration ---${c.reset}`);

  await check('Saga executes sequential steps and captures step results', async () => {
    const saga = new Saga('TestSuccessSaga');
    saga.addStep('step1', async (ctx) => ({ step1_val: ctx.input * 2 }));
    saga.addStep('step2', async (ctx) => ({ step2_val: ctx.stepResults.step1.step1_val + 5 }));

    const res = await saga.execute({ input: 10 });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.context.stepResults.step2.step2_val, 25);
  });

  await check('Saga automatically executes backward compensating rollback on step failure', async () => {
    const saga = new Saga('TestFailureSaga');
    let step1Compensated = false;
    let step2Compensated = false;

    // Step 1: Allocates resource
    saga.addStep(
      'allocate_resource',
      async () => ({ allocated: true }),
      async () => { step1Compensated = true; }
    );

    // Step 2: Creates ledger entry
    saga.addStep(
      'create_ledger',
      async () => ({ ledger_id: 'led_123' }),
      async () => { step2Compensated = true; }
    );

    // Step 3: Simulates external network failure
    saga.addStep(
      'charge_gateway',
      async () => { throw new Error('Carrier timeout simulation'); },
      async () => {}
    );

    let caughtError = null;
    try {
      await saga.execute({});
    } catch (err) {
      caughtError = err;
    }

    assert(caughtError, 'Saga should have thrown an error');
    assert.strictEqual(step2Compensated, true, 'Step 2 must have executed compensation rollback');
    assert.strictEqual(step1Compensated, true, 'Step 1 must have executed compensation rollback');
  });

  await check('Production Booking Checkout Saga definition is valid', async () => {
    const bookingSaga = createBookingCheckoutSaga();
    assert.strictEqual(bookingSaga.name, 'BookingCheckoutSaga');
    assert.strictEqual(bookingSaga.steps.length, 4);
    assert.deepStrictEqual(
      bookingSaga.steps.map(s => s.name),
      ['reserve_date_tokens', 'create_booking_record', 'record_escrow_hold', 'dispatch_confirmation_alert']
    );
  });

  // ── 2. Database Read Replica & Ping Diagnostics ─────────────────
  console.log(`\n${c.cyan}--- 2. Database Read Replica & Health Diagnostics ---${c.reset}`);

  await check('pingDB returns operational latency without throwing', async () => {
    const ping = await pingDB();
    assert.strictEqual(ping.ok, true);
    assert(typeof ping.latency_ms === 'number');
    assert(ping.latency_ms >= 0);
  });

  await check('readDb proxy routes queries successfully', async () => {
    const count = await readDb.collection('properties').countDocuments();
    assert(typeof count === 'number');
  });

  // ── 3. Chaos Fault Injection & Circuit Breaker Recovery ────────
  console.log(`\n${c.cyan}--- 3. Chaos Fault Injection & Resilience Recovery ---${c.reset}`);

  await check('Chaos simulator trips breaker and triggers fast-fail', async () => {
    const tripResult = chaos.tripBreaker('Safaricom_Daraja', 5000);
    assert.strictEqual(tripResult.state, 'OPEN');
    assert.strictEqual(mpesaBreaker.state, 'OPEN');

    let fastFailed = false;
    try {
      await mpesaBreaker.execute(async () => 'SHOULD_NOT_EXECUTE');
    } catch (err) {
      if (err.message.includes('temporarily degraded') || err.message.includes('OPEN')) {
        fastFailed = true;
      }
    }
    assert.strictEqual(fastFailed, true, 'Circuit should fast-fail while tripped');

    // Restore breaker
    const resetResult = chaos.resetBreaker('Safaricom_Daraja');
    assert.strictEqual(resetResult.state, 'CLOSED');
    assert.strictEqual(mpesaBreaker.state, 'CLOSED');

    const passResult = await mpesaBreaker.execute(async () => 'PASS');
    assert.strictEqual(passResult, 'PASS');
  });

  await check('Chaos simulator health diagnostic produces unified report', async () => {
    const diag = await chaos.runHealthDiagnostic();
    assert.strictEqual(diag.database_connectivity.healthy, true);
    assert(diag.circuit_breakers.mpesa !== undefined);
    assert.strictEqual(diag.resilience_passed, true);
  });

  // ── Summary ────────────────────────────────────────────────────
  console.log(`\n${c.cyan}================================================================${c.reset}`);
  console.log(`  Tests completed: ${c.green}${passed} passed${c.reset}, ${failed > 0 ? c.red : c.green}${failed} failed${c.reset}`);
  console.log(`${c.cyan}================================================================${c.reset}\n`);

  if (getClient()) {
    await getClient().close();
  }

  process.exit(failed === 0 ? 0 : 1);
}

runPhase4Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
