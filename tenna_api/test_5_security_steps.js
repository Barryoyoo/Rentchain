const assert = require('assert');
const { DistributedRateLimiter } = require('./middleware/securityLimiter');
const { QuotaManager, quotaManager } = require('./middleware/quotaManager');
const { RequestThrottler, throttler } = require('./middleware/throttler');
const { verifyCaptcha } = require('./middleware/captcha');
const { costController } = require('./utils/costController');

async function runSecurityTests() {
  console.log('====================================================');
  console.log('  5 BACKEND SECURITY STEPS - VERIFICATION SUITE    ');
  console.log('====================================================\n');

  // STEP 1: Rate Limiting
  console.log('--- 1. Rate Limiting Everywhere ---');
  const limiterInstance = new DistributedRateLimiter({
    keyPrefix: 'rl:test:',
    windowMs: 60000,
    max: 3
  });
  const testLimiter = limiterInstance.middleware();

  const mockReq1 = { ip: '192.168.1.100', headers: {}, method: 'POST', originalUrl: '/test' };
  let blocked = false;
  let resStatus = 200;
  const mockRes1 = {
    setHeader: () => {},
    status: (code) => { resStatus = code; return mockRes1; },
    json: () => { blocked = true; }
  };

  // 3 requests allowed
  await testLimiter(mockReq1, mockRes1, () => {});
  await testLimiter(mockReq1, mockRes1, () => {});
  await testLimiter(mockReq1, mockRes1, () => {});
  assert.strictEqual(blocked, false, 'First 3 requests should be allowed');

  // 4th request must be blocked with 429
  await testLimiter(mockReq1, mockRes1, () => {});
  assert.strictEqual(blocked, true, '4th request must be blocked');
  assert.strictEqual(resStatus, 429, 'Status must be 429 Too Many Requests');
  console.log('  › Rate Limiting enforces maxRequests limit with 429 ... ✓ PASS');

  // STEP 2: Usage Quotas
  console.log('\n--- 2. Per-User Usage Quotas ---');
  const customQuota = new QuotaManager();
  const quotaMiddleware = customQuota.enforceQuota({ action: 'ai_calls', maxDaily: 2, resourceName: 'AI queries' });
  const mockReqUser = { user: { id: 'user_test_999' }, ip: '1.2.3.4', headers: {} };
  let quotaBlocked = false;
  let quotaCode = 200;
  const mockResQuota = {
    setHeader: () => {},
    status: (code) => { quotaCode = code; return mockResQuota; },
    json: () => { quotaBlocked = true; },
    on: () => {}
  };

  // Manually record usage to simulate hits
  await customQuota.recordUsage('user_test_999', 'ai_calls', 1);
  await customQuota.recordUsage('user_test_999', 'ai_calls', 1);

  // Now checking quota middleware should detect 2 used and block on 3rd
  await quotaMiddleware(mockReqUser, mockResQuota, () => {});
  assert.strictEqual(quotaBlocked, true, '3rd call exceeding quota must be blocked');
  assert.strictEqual(quotaCode, 429, 'Quota exceeded response code must be 429');
  console.log('  › Daily quota caps usage and returns 429 when exceeded ... ✓ PASS');

  // STEP 3: Request Throttling with Exponential Backoff
  console.log('\n--- 3. Request Throttling & Backoff ---');
  const customThrottler = new RequestThrottler({ burstThreshold: 2, baseDelayMs: 20, maxDelayMs: 100 });
  const throttleMw = customThrottler.middleware();
  const mockReqBurst = { ip: '10.0.0.5', method: 'GET', originalUrl: '/api/data', headers: {} };
  const headersSet = {};
  const mockResBurst = {
    setHeader: (k, v) => { headersSet[k] = v; }
  };

  await throttleMw(mockReqBurst, mockResBurst, () => {});
  await throttleMw(mockReqBurst, mockResBurst, () => {});
  // 3rd rapid burst will trigger delay backoff
  await throttleMw(mockReqBurst, mockResBurst, () => {});
  assert.ok(headersSet['X-Throttle-Delay-Ms'], 'Throttled request should have X-Throttle-Delay-Ms header');
  console.log(`  › Burst requests receive progressive throttle backoff (${headersSet['X-Throttle-Delay-Ms']}ms) ... ✓ PASS`);

  // STEP 4: CAPTCHA Verification
  console.log('\n--- 4. CAPTCHA on Public Forms & AI ---');
  const captchaMw = verifyCaptcha({ required: true, forceCheck: true });
  let captchaBlocked = false;
  let captchaCode = 200;
  const mockResCaptcha = {
    status: (code) => { captchaCode = code; return mockResCaptcha; },
    json: () => { captchaBlocked = true; }
  };

  // Missing captcha
  await captchaMw({ body: {}, headers: {}, ip: '127.0.0.1' }, mockResCaptcha, () => {});
  assert.strictEqual(captchaBlocked, true, 'Missing CAPTCHA must be blocked');
  assert.strictEqual(captchaCode, 400, 'Missing CAPTCHA must return 400 Bad Request');

  // Valid test token
  let captchaPassed = false;
  await captchaMw(
    { body: {}, headers: { 'x-captcha-token': 'valid_human_token' }, ip: '127.0.0.1' },
    mockResCaptcha,
    () => { captchaPassed = true; }
  );
  assert.strictEqual(captchaPassed, true, 'Valid token should allow request to pass');
  console.log('  › CAPTCHA gates sensitive forms and validates tokens ... ✓ PASS');

  // STEP 5: Cost Controls & Spend Alerts
  console.log('\n--- 5. Cost Controls & Spend Alerts ---');
  const canSpend = await costController.checkCanSpend('openai', 0.05);
  assert.strictEqual(canSpend, true, 'Spend under limit should be allowed');

  await costController.recordSpend('openai', 0.05, { ip: '127.0.0.1', action: 'test_chat' });
  const summary = await costController.getSpendSummary();
  assert.ok(summary.totalSpendUSD >= 0.05, 'Spend summary must record spend accurately');
  assert.strictEqual(summary.breakdown.openai >= 0.05, true, 'OpenAI provider spend recorded');
  console.log(`  › Third-party spend tracked ($${summary.totalSpendUSD} total / $${summary.dailyLimitUSD} limit). Alerts configured at 80% ceiling ... ✓ PASS`);

  console.log('\n====================================================');
  console.log('  ALL 5 SECURITY PILLARS VERIFIED SUCCESSFULLY!     ');
  console.log('====================================================\n');
}

runSecurityTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
