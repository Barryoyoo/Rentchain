/**
 * RentChain Kenya - Full System Test Suite
 * =========================================
 * Tests all major API endpoints across all user roles:
 *  - SuperAdmin
 *  - Agency Admin
 *  - Agent
 *  - Tenant
 *
 * Run: node system_test.js
 */

const http = require('http');
const https = require('https');

// ── Configuration ────────────────────────────────────────────────────────────
const BASE_URL  = process.env.API_URL || 'http://localhost:8080';
const SUBDOMAIN = process.env.TEST_SUBDOMAIN || 'test';

const CREDS = {
  superadmin: {
    email:    process.env.ADMIN_EMAIL    || 'info.rentchain@gmail.com',
    password: process.env.ADMIN_PASSWORD || '3973@Admin'
  },
  admin: {
    email:    process.env.TEST_ADMIN_EMAIL    || 'admin@test.com',
    password: process.env.TEST_ADMIN_PASSWORD || 'admin123'
  },
  agent: {
    email:    process.env.TEST_AGENT_EMAIL    || 'agent@test.com',
    password: process.env.TEST_AGENT_PASSWORD || 'agent123'
  },
  tenant1: {
    email:    process.env.TEST_TENANT_1_EMAIL    || 'tenant1@test.com',
    password: process.env.TEST_TENANT_1_PASSWORD || 'tenant123'
  }
};

// ── Colour helpers ────────────────────────────────────────────────────────────
const c = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  green:  '\x1b[32m',
  red:    '\x1b[31m',
  yellow: '\x1b[33m',
  cyan:   '\x1b[36m',
  blue:   '\x1b[34m',
  grey:   '\x1b[90m'
};

// ── State ─────────────────────────────────────────────────────────────────────
const state = {
  cookies:    {},   // { roleName: 'cookie string' }
  results:    [],   // { suite, name, passed, note }
  firstPropId: null,
  firstTenantId: null,
  firstTxId: null,
};

let passCount = 0;
let failCount = 0;
let skipCount = 0;

// ── HTTP helper ───────────────────────────────────────────────────────────────
function request(method, path, { body, cookie, subdomain, noBypass } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const lib = url.protocol === 'https:' ? https : http;
    const bodyStr = body ? JSON.stringify(body) : null;

    const headers = {
      'Content-Type': 'application/json',
    };
    if (cookie)    headers['Cookie']      = cookie;
    if (subdomain) headers['x-subdomain'] = subdomain;
    if (bodyStr)   headers['Content-Length'] = Buffer.byteLength(bodyStr);
    if (!noBypass) headers['x-bypass-rate-limit'] = 'true';

    const req = lib.request({
      hostname: url.hostname,
      port:     url.port || (url.protocol === 'https:' ? 443 : 80),
      path:     url.pathname + url.search,
      method,
      headers
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        // Extract Set-Cookie
        const setCookie = res.headers['set-cookie'];
        let cookieStr = null;
        if (setCookie) {
          cookieStr = setCookie.map(c => c.split(';')[0]).join('; ');
        }
        let json;
        try { json = JSON.parse(data); } catch { json = data; }
        resolve({ status: res.statusCode, body: json, cookie: cookieStr, headers: res.headers });
      });
    });

    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

// ── Assertion helper ─────────────────────────────────────────────────────────
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// ── Test runner ───────────────────────────────────────────────────────────────
let currentSuite = '';

function suite(name) {
  currentSuite = name;
  console.log(`\n${c.bold}${c.cyan}━━━  ${name}  ━━━${c.reset}`);
}

async function test(name, fn) {
  process.stdout.write(`  ${c.grey}›${c.reset} ${name} ... `);
  try {
    await fn();
    console.log(`${c.green}✓ PASS${c.reset}`);
    state.results.push({ suite: currentSuite, name, passed: true });
    passCount++;
  } catch (err) {
    const note = err.message || String(err);
    console.log(`${c.red}✗ FAIL${c.reset} ${c.grey}(${note})${c.reset}`);
    state.results.push({ suite: currentSuite, name, passed: false, note });
    failCount++;
  }
}

function skip(name, reason) {
  console.log(`  ${c.yellow}⊘ SKIP${c.reset} ${name} ${c.grey}– ${reason}${c.reset}`);
  state.results.push({ suite: currentSuite, name, passed: null, note: reason });
  skipCount++;
}

// ══════════════════════════════════════════════════════════════════════════════
//  TEST SUITES
// ══════════════════════════════════════════════════════════════════════════════

// ── 1. Infrastructure ─────────────────────────────────────────────────────────
async function testInfrastructure() {
  suite('1. Infrastructure & Health');

  await test('GET /api/health returns healthy', async () => {
    const r = await request('GET', '/api/health');
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.body.status === 'healthy', `Expected healthy, got ${r.body.status}`);
  });

  await test('GET /api/public/subdomain/test resolves agency', async () => {
    const r = await request('GET', `/api/public/subdomain/${SUBDOMAIN}`);
    // 200 means agency exists; 404 means seed data missing
    assert([200, 404].includes(r.status), `Unexpected status ${r.status}`);
    if (r.status === 200) {
      assert(r.body.subdomain === SUBDOMAIN, 'Subdomain mismatch');
      state.companyId = r.body.company_id;
    }
  });

  await test('GET /api/public/subdomain/nonexistent returns 404', async () => {
    const r = await request('GET', '/api/public/subdomain/nonexistentxyz999');
    assert(r.status === 404, `Expected 404, got ${r.status}`);
  });

  await test('GET unknown route returns 404', async () => {
    const r = await request('GET', '/api/no-such-route-xyz');
    assert(r.status === 404, `Expected 404, got ${r.status}`);
  });
}

// ── 2. Authentication ─────────────────────────────────────────────────────────
async function testAuthentication() {
  suite('2. Authentication');

  // SuperAdmin login
  await test('SuperAdmin login succeeds', async () => {
    const r = await request('POST', '/api/auth/login', {
      body: { email: CREDS.superadmin.email, password: CREDS.superadmin.password }
    });
    assert(r.status === 200, `Expected 200, got ${r.status}. Body: ${JSON.stringify(r.body)}`);
    assert(r.body.role === 'superadmin', `Expected role=superadmin, got ${r.body.role}`);
    assert(r.cookie, 'Expected Set-Cookie header');
    state.cookies.superadmin = r.cookie;
  });

  // Upgrade company test to enterprise_agency using superadmin cookie
  await test('Upgrade test company to enterprise_agency tier', async () => {
    if (!state.cookies.superadmin || !state.companyId) {
      skip('Upgrade company test', 'No superadmin cookie or companyId');
      return;
    }
    const r = await request('PUT', `/api/superadmin/companies/${state.companyId}/status`, {
      cookie: state.cookies.superadmin,
      body: { tier: 'enterprise_agency' }
    });
    assert(r.status === 200, `Expected 200, got ${r.status}. Body: ${JSON.stringify(r.body)}`);
  });

  // Agency Admin login
  await test('Agency Admin login succeeds', async () => {
    const r = await request('POST', '/api/auth/login', {
      body: { email: CREDS.admin.email, password: CREDS.admin.password },
      subdomain: SUBDOMAIN
    });
    if (r.status === 401 || r.status === 404) {
      skip('Agency Admin login', 'Test agency/admin not seeded');
      return;
    }
    assert(r.status === 200, `Expected 200, got ${r.status}. Body: ${JSON.stringify(r.body)}`);
    assert(['admin', 'superadmin'].includes(r.body.role), `Unexpected role: ${r.body.role}`);
    state.cookies.admin = r.cookie;
  });

  // Agent login
  await test('Agent login succeeds', async () => {
    const r = await request('POST', '/api/auth/login', {
      body: { email: CREDS.agent.email, password: CREDS.agent.password },
      subdomain: SUBDOMAIN
    });
    if (r.status === 401 || r.status === 404) {
      skip('Agent login', 'Test agent not seeded');
      return;
    }
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    state.cookies.agent = r.cookie;
  });

  // Tenant login
  await test('Tenant login succeeds', async () => {
    const r = await request('POST', '/api/auth/login', {
      body: { email: CREDS.tenant1.email, password: CREDS.tenant1.password },
      subdomain: SUBDOMAIN
    });
    if (r.status === 401 || r.status === 404) {
      skip('Tenant login', 'Test tenant not seeded');
      return;
    }
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    state.cookies.tenant = r.cookie;
  });

  // Invalid credentials
  await test('Login with wrong password returns 401', async () => {
    const r = await request('POST', '/api/auth/login', {
      body: { email: CREDS.superadmin.email, password: 'wrongpassword123!' }
    });
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  // Wrong agency
  await test('Login with wrong agency returns 404', async () => {
    const r = await request('POST', '/api/auth/login', {
      body: { email: CREDS.admin.email, password: CREDS.admin.password, agency_name: 'NonExistentAgency999' }
    });
    assert(r.status === 404, `Expected 404, got ${r.status}`);
  });

  // GET /auth/me – authenticated
  await test('GET /auth/me returns current user', async () => {
    if (!state.cookies.superadmin) { skip('/auth/me', 'No superadmin cookie'); return; }
    const r = await request('GET', '/api/auth/me', { cookie: state.cookies.superadmin });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.body.role === 'superadmin', `Expected superadmin role, got ${r.body.role}`);
  });

  // GET /auth/me – unauthenticated
  await test('GET /auth/me without token returns 401', async () => {
    const r = await request('GET', '/api/auth/me');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  // Forgot password
  await test('POST /auth/forgot-password accepts valid email', async () => {
    const r = await request('POST', '/api/auth/forgot-password', {
      body: { email: 'nonexistent_safe_test@example.com' }
    });
    // Should return 200 even for missing emails (security by design)
    assert([200, 404].includes(r.status), `Unexpected status ${r.status}`);
  });

  // Logout
  await test('POST /auth/logout clears cookie', async () => {
    if (!state.cookies.superadmin) { skip('logout', 'No cookie'); return; }
    const r = await request('POST', '/api/auth/logout', { cookie: state.cookies.superadmin });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    // Re-login to get fresh cookies
    const re = await request('POST', '/api/auth/login', {
      body: { email: CREDS.superadmin.email, password: CREDS.superadmin.password }
    });
    if (re.cookie) state.cookies.superadmin = re.cookie;
  });
}

// ── 3. User Management ────────────────────────────────────────────────────────
async function testUserManagement() {
  suite('3. User Management');

  await test('GET /users requires admin role', async () => {
    if (!state.cookies.admin) { skip('GET /users', 'No admin cookie'); return; }
    const r = await request('GET', '/api/users', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}. Body: ${JSON.stringify(r.body)}`);
    assert(Array.isArray(r.body), `Expected array, got ${typeof r.body}`);
  });

  await test('GET /users blocked for unauthenticated users', async () => {
    const r = await request('GET', '/api/users');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await test('Agent cannot access /users (403)', async () => {
    if (!state.cookies.agent) { skip('Agent /users access', 'No agent cookie'); return; }
    const r = await request('GET', '/api/users', {
      cookie: state.cookies.agent,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 403, `Expected 403, got ${r.status}`);
  });
}

// ── 4. Properties ─────────────────────────────────────────────────────────────
async function testProperties() {
  suite('4. Properties');

  // Public listing
  await test('GET /public/properties returns list', async () => {
    const r = await request('GET', `/api/public/properties`, {
      subdomain: SUBDOMAIN
    });
    assert([200, 404].includes(r.status), `Unexpected status ${r.status}`);
    if (r.status === 200 && Array.isArray(r.body) && r.body.length > 0) {
      state.firstPropId = r.body[0].property_id;
    } else if (r.status === 200 && r.body.data && r.body.data.length > 0) {
      state.firstPropId = r.body.data[0].property_id;
    }
  });

  // Public single property
  await test('GET /public/properties/:id returns property or 404', async () => {
    if (!state.firstPropId) { skip('Single public property', 'No property found'); return; }
    const r = await request('GET', `/api/public/properties/${state.firstPropId}`);
    assert([200, 404].includes(r.status), `Unexpected status ${r.status}`);
  });

  // Authenticated listing
  await test('GET /properties requires authentication', async () => {
    const r = await request('GET', '/api/properties');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await test('GET /properties returns list for admin', async () => {
    if (!state.cookies.admin) { skip('GET /properties', 'No admin cookie'); return; }
    const r = await request('GET', '/api/properties', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}. Body: ${JSON.stringify(r.body).slice(0,200)}`);
    if (Array.isArray(r.body) && r.body.length > 0) state.firstPropId = r.body[0].property_id;
    else if (r.body.data && r.body.data.length > 0) state.firstPropId = r.body.data[0].property_id;
  });

  await test('GET /properties/:id returns property details for admin', async () => {
    if (!state.cookies.admin || !state.firstPropId) { skip('GET /properties/:id', 'No admin or property'); return; }
    const r = await request('GET', `/api/properties/${state.firstPropId}`, {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert([200, 404].includes(r.status), `Unexpected status ${r.status}`);
  });

  await test('POST /properties requires auth', async () => {
    const r = await request('POST', '/api/properties', {
      body: { title: 'Test Property', type: 'apartment' }
    });
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });
}

// ── 5. Tenants ────────────────────────────────────────────────────────────────
async function testTenants() {
  suite('5. Tenants');

  await test('GET /tenants requires agent/admin role', async () => {
    if (!state.cookies.admin) { skip('GET /tenants', 'No admin cookie'); return; }
    const r = await request('GET', '/api/tenants', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}. Body: ${JSON.stringify(r.body).slice(0,200)}`);
    if (Array.isArray(r.body) && r.body.length > 0) state.firstTenantId = r.body[0].tenant_id;
    else if (r.body.data && r.body.data.length > 0) state.firstTenantId = r.body.data[0].tenant_id;
  });

  await test('GET /tenants blocked for unauthenticated', async () => {
    const r = await request('GET', '/api/tenants');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await test('GET /tenants/me for tenant role', async () => {
    if (!state.cookies.tenant) { skip('GET /tenants/me', 'No tenant cookie'); return; }
    const r = await request('GET', '/api/tenants/me', {
      cookie: state.cookies.tenant,
      subdomain: SUBDOMAIN
    });
    assert([200, 404].includes(r.status), `Unexpected status ${r.status}`);
  });

  await test('GET /tenants/:id returns tenant for admin', async () => {
    if (!state.cookies.admin || !state.firstTenantId) { skip('GET /tenants/:id', 'No admin cookie or tenant'); return; }
    const r = await request('GET', `/api/tenants/${state.firstTenantId}`, {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert([200, 404].includes(r.status), `Unexpected status ${r.status}`);
  });
}

// ── 6. Transactions ───────────────────────────────────────────────────────────
async function testTransactions() {
  suite('6. Transactions');

  await test('GET /transactions requires agent/admin', async () => {
    if (!state.cookies.admin) { skip('GET /transactions', 'No admin cookie'); return; }
    const r = await request('GET', '/api/transactions', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    if (Array.isArray(r.body) && r.body.length > 0) state.firstTxId = r.body[0].transaction_id;
    else if (r.body.data && r.body.data.length > 0) state.firstTxId = r.body.data[0].transaction_id;
  });

  await test('GET /transactions blocked for unauthenticated', async () => {
    const r = await request('GET', '/api/transactions');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await test('GET /transactions/me for tenant', async () => {
    if (!state.cookies.tenant) { skip('GET /transactions/me', 'No tenant cookie'); return; }
    const r = await request('GET', '/api/transactions/me', {
      cookie: state.cookies.tenant,
      subdomain: SUBDOMAIN
    });
    assert([200, 401, 403].includes(r.status), `Unexpected status ${r.status}`);
  });
}

// ── 7. Analytics ──────────────────────────────────────────────────────────────
async function testAnalytics() {
  suite('7. Analytics');

  await test('GET /analytics/dashboard requires auth', async () => {
    const r = await request('GET', '/api/analytics/dashboard');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await test('GET /analytics/dashboard returns data for admin', async () => {
    if (!state.cookies.admin) { skip('Analytics dashboard', 'No admin cookie'); return; }
    const r = await request('GET', '/api/analytics/dashboard', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}. Body: ${JSON.stringify(r.body).slice(0,300)}`);
  });

  await test('GET /analytics/properties/:id returns data for admin', async () => {
    if (!state.cookies.admin || !state.firstPropId) { skip('Property analytics', 'No admin cookie or property'); return; }
    const r = await request('GET', `/api/analytics/properties/${state.firstPropId}`, {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert([200, 404].includes(r.status), `Unexpected status ${r.status}`);
  });
}

// ── 8. Verifications ─────────────────────────────────────────────────────────
async function testVerifications() {
  suite('8. Verifications');

  await test('GET /verifications requires agent/admin', async () => {
    if (!state.cookies.admin) { skip('GET /verifications', 'No admin cookie'); return; }
    const r = await request('GET', '/api/verifications', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
  });

  await test('GET /verifications blocked for unauthenticated', async () => {
    const r = await request('GET', '/api/verifications');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });
}

// ── 9. Maintenance ───────────────────────────────────────────────────────────
async function testMaintenance() {
  suite('9. Maintenance Requests');

  await test('GET /maintenance requires agent/admin', async () => {
    if (!state.cookies.admin) { skip('GET /maintenance', 'No admin cookie'); return; }
    const r = await request('GET', '/api/maintenance', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
  });

  await test('GET /maintenance/me for tenant', async () => {
    if (!state.cookies.tenant) { skip('GET /maintenance/me', 'No tenant cookie'); return; }
    const r = await request('GET', '/api/maintenance/me', {
      cookie: state.cookies.tenant,
      subdomain: SUBDOMAIN
    });
    assert([200, 404].includes(r.status), `Unexpected status ${r.status}`);
  });

  await test('GET /maintenance blocked for unauthenticated', async () => {
    const r = await request('GET', '/api/maintenance');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });
}

// ── 10. Communities ──────────────────────────────────────────────────────────
async function testCommunities() {
  suite('10. Communities');

  await test('GET /communities requires agent/admin', async () => {
    if (!state.cookies.admin) { skip('GET /communities', 'No admin cookie'); return; }
    const r = await request('GET', '/api/communities', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
  });

  await test('GET /communities blocked for unauthenticated', async () => {
    const r = await request('GET', '/api/communities');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });
}

// ── 11. Notifications ────────────────────────────────────────────────────────
async function testNotifications() {
  suite('11. Notifications');

  await test('GET /notifications requires auth', async () => {
    const r = await request('GET', '/api/notifications');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await test('GET /notifications returns list for admin', async () => {
    if (!state.cookies.admin) { skip('GET /notifications', 'No admin cookie'); return; }
    const r = await request('GET', '/api/notifications', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
  });
}

// ── 12. Audit Logs ────────────────────────────────────────────────────────────
async function testAuditLogs() {
  suite('12. Audit Logs');

  await test('GET /audit-logs requires admin', async () => {
    if (!state.cookies.admin) { skip('GET /audit-logs', 'No admin cookie'); return; }
    const r = await request('GET', '/api/audit-logs', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
  });

  await test('GET /audit-logs blocked for unauthenticated', async () => {
    const r = await request('GET', '/api/audit-logs');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await test('Agent cannot access audit logs (403)', async () => {
    if (!state.cookies.agent) { skip('Agent audit-logs block', 'No agent cookie'); return; }
    const r = await request('GET', '/api/audit-logs', {
      cookie: state.cookies.agent,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 403, `Expected 403, got ${r.status}`);
  });
}

// ── 13. Settings ─────────────────────────────────────────────────────────────
async function testSettings() {
  suite('13. Settings');

  await test('GET /settings/agency requires admin', async () => {
    if (!state.cookies.admin) { skip('GET /settings/agency', 'No admin cookie'); return; }
    const r = await request('GET', '/api/settings/agency', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert([200, 404].includes(r.status), `Unexpected status ${r.status}`);
  });

  await test('GET /settings/system requires superadmin', async () => {
    if (!state.cookies.superadmin) { skip('GET /settings/system', 'No superadmin cookie'); return; }
    const r = await request('GET', '/api/settings/system', {
      cookie: state.cookies.superadmin
    });
    assert([200, 404].includes(r.status), `Unexpected status ${r.status}`);
  });

  await test('GET /settings/system blocked for admin (403)', async () => {
    if (!state.cookies.admin) { skip('settings/system admin block', 'No admin cookie'); return; }
    const r = await request('GET', '/api/settings/system', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 403, `Expected 403, got ${r.status}`);
  });
}

// ── 14. SuperAdmin ───────────────────────────────────────────────────────────
async function testSuperAdmin() {
  suite('14. SuperAdmin Endpoints');

  await test('GET /superadmin/companies requires superadmin', async () => {
    if (!state.cookies.superadmin) { skip('GET /superadmin/companies', 'No superadmin cookie'); return; }
    const r = await request('GET', '/api/superadmin/companies', {
      cookie: state.cookies.superadmin
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(Array.isArray(r.body) || (r.body && typeof r.body === 'object'), 'Expected array or object');
  });

  await test('GET /superadmin/companies blocked for admin (403)', async () => {
    if (!state.cookies.admin) { skip('superadmin/companies admin block', 'No admin cookie'); return; }
    const r = await request('GET', '/api/superadmin/companies', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 403, `Expected 403, got ${r.status}`);
  });

  await test('GET /superadmin/billing requires superadmin', async () => {
    if (!state.cookies.superadmin) { skip('GET /superadmin/billing', 'No superadmin cookie'); return; }
    const r = await request('GET', '/api/superadmin/billing', {
      cookie: state.cookies.superadmin
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
  });

  await test('GET /superadmin/billing blocked for admin (403)', async () => {
    if (!state.cookies.admin) { skip('superadmin/billing admin block', 'No admin cookie'); return; }
    const r = await request('GET', '/api/superadmin/billing', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 403, `Expected 403, got ${r.status}`);
  });
}

// ── 15. Newsletter & Public ──────────────────────────────────────────────────
async function testPublicEndpoints() {
  suite('15. Public Endpoints');

  await test('POST /public/subscribe with valid email', async () => {
    const r = await request('POST', '/api/public/subscribe', {
      body: { email: 'systemtest_subscriber@example.com' }
    });
    assert(r.status === 200, `Expected 200, got ${r.status}. Body: ${JSON.stringify(r.body)}`);
  });

  await test('POST /public/subscribe without email returns 400', async () => {
    const r = await request('POST', '/api/public/subscribe', { body: {} });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
  });
}

// ── 16. Input Validation & Security ──────────────────────────────────────────
async function testSecurity() {
  suite('16. Security & Input Validation');

  await test('Login with empty body returns 4xx', async () => {
    const r = await request('POST', '/api/auth/login', { body: {} });
    assert(r.status >= 400 && r.status < 500, `Expected 4xx, got ${r.status}`);
  });

  await test('Register landlord without required fields returns 400', async () => {
    const r = await request('POST', '/api/auth/register-landlord', { body: { name: 'Test' } });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
  });

  await test('Register without agency context returns 400', async () => {
    const r = await request('POST', '/api/auth/register', {
      body: { email: 'test@test.com', password: 'pass123', name: 'Test', role: 'agent' }
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
  });

  await test('Accessing protected route with malformed token returns 401', async () => {
    const r = await request('GET', '/api/auth/me', { cookie: 'access_token=definitely-not-a-valid-jwt' });
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await test('Accessing protected route with expired/invalid Bearer token returns 401', async () => {
    const fakeToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmYWtlIiwiZW1haWwiOiJmYWtlQHRlc3QuY29tIiwicm9sZSI6ImFkbWluIiwidHlwZSI6ImFjY2VzcyIsImlhdCI6MTYwMDAwMDAwMCwiZXhwIjoxNjAwMDAwMDAxfQ.fake-signature';
    const r = await request('GET', '/api/auth/me', {
      cookie: `access_token=${fakeToken}`
    });
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });
}

// ── 17. BnB Bookings & Date Overlaps ──────────────────────────────────────────
async function testBookings() {
  suite('17. BnB Bookings & Date Overlaps');

  let testPropId = null;

  await test('Create bnb property', async () => {
    if (!state.cookies.admin) { skip('Create bnb property', 'No admin cookie'); return; }
    const r = await request('POST', '/api/properties', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN,
      body: {
        title: 'Riverside Suite 10',
        description: 'Cozy suite for short stays',
        location: 'Riverside, Nairobi',
        price: 5000,
        property_type: 'bnb',
        rooms: [{ room_number: 'A1' }]
      }
    });
    assert(r.status === 200, `Expected 200, got ${r.status}. Body: ${JSON.stringify(r.body)}`);
    testPropId = r.body.property_id;
  });

  await test('GET check availability returns true', async () => {
    if (!state.cookies.admin || !testPropId) { skip('Check availability', 'No admin or property'); return; }
    const r = await request('GET', `/api/bookings/check-availability?property_id=${testPropId}&room_number=A1&check_in_date=2026-09-01&check_out_date=2026-09-05`, {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.body.available === true, 'Expected room to be available');
  });

  let testBookingId = null;
  await test('POST create booking stay', async () => {
    if (!state.cookies.admin || !testPropId) { skip('Create booking stay', 'No admin or property'); return; }
    const r = await request('POST', '/api/bookings', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN,
      body: {
        property_id: testPropId,
        room_number: 'A1',
        guest_name: 'Jane Doe',
        guest_phone: '+254700111222',
        guest_email: 'jane.doe@example.com',
        check_in_date: '2026-09-01',
        check_out_date: '2026-09-05'
      }
    });
    assert(r.status === 200, `Expected 200, got ${r.status}. Body: ${JSON.stringify(r.body)}`);
    assert(r.body.status === 'pending_agreement', 'Expected status to be pending_agreement');
    testBookingId = r.body.booking_id;
  });

  await test('GET check availability returns false for overlapped dates', async () => {
    if (!state.cookies.admin || !testPropId) { skip('Check availability', 'No admin or property'); return; }
    const r = await request('GET', `/api/bookings/check-availability?property_id=${testPropId}&room_number=A1&check_in_date=2026-09-03&check_out_date=2026-09-07`, {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.body.available === false, 'Expected room to be booked');
  });

  await test('POST overlapping booking request fails with 400', async () => {
    if (!state.cookies.admin || !testPropId) { skip('Overlapping booking', 'No admin or property'); return; }
    const r = await request('POST', '/api/bookings', {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN,
      body: {
        property_id: testPropId,
        room_number: 'A1',
        guest_name: 'John Smith',
        guest_phone: '+254700333444',
        guest_email: 'john.smith@example.com',
        check_in_date: '2026-09-03',
        check_out_date: '2026-09-07'
      }
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
  });

  await test('PUT confirm booking stay', async () => {
    if (!state.cookies.admin || !testBookingId) { skip('Confirm booking stay', 'No admin or booking'); return; }
    const r = await request('PUT', `/api/bookings/${testBookingId}/confirm`, {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
  });

  await test('PUT cancel booking stay', async () => {
    if (!state.cookies.admin || !testBookingId) { skip('Cancel booking stay', 'No admin or booking'); return; }
    const r = await request('PUT', `/api/bookings/${testBookingId}/cancel`, {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
  });

  await test('GET check availability returns true after cancellation', async () => {
    if (!state.cookies.admin || !testPropId) { skip('Check availability after cancel', 'No admin or property'); return; }
    const r = await request('GET', `/api/bookings/check-availability?property_id=${testPropId}&room_number=A1&check_in_date=2026-09-01&check_out_date=2026-09-05`, {
      cookie: state.cookies.admin,
      subdomain: SUBDOMAIN
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.body.available === true, 'Expected room to be available again');
  });
}

// ── 18. NoSQL Injection & Rate Limits ─────────────────────────────────────────
async function testNoSQLAndRateLimits() {
  suite('18. NoSQL Injection & Rate Limiting');

  await test('NoSQL Injection check on login fails', async () => {
    const r = await request('POST', '/api/auth/login', {
      body: {
        email: { '$gt': '' },
        password: 'anypassword'
      }
    });
    assert(r.status === 400 || r.status === 401, `Expected 400 or 401, got ${r.status}`);
  });

  await test('Rate limiting triggers on auth route after many requests', async () => {
    let status429Triggered = false;
    for (let i = 0; i < 12; i++) {
      const r = await request('POST', '/api/auth/login', {
        body: { email: 'ratelimit_test@example.com', password: 'password' },
        noBypass: true
      });
      if (r.status === 429) {
        status429Triggered = true;
        break;
      }
    }
    assert(status429Triggered, 'Expected rate limiter to trigger HTTP 429');

    // Wait 1.1s for test rate window reset so next runs are clean
    await new Promise(resolve => setTimeout(resolve, 1100));
  });
}

// ══════════════════════════════════════════════════════════════════════════════
//  MAIN RUNNER
// ══════════════════════════════════════════════════════════════════════════════
async function run() {
  console.log(`\n${c.bold}${c.blue}╔══════════════════════════════════════════════════════╗`);
  console.log(`║       RentChain Kenya – Full System Test Suite        ║`);
  console.log(`╚══════════════════════════════════════════════════════╝${c.reset}`);
  console.log(`${c.grey}  API Base URL : ${BASE_URL}`);
  console.log(`  Test Agency  : ${SUBDOMAIN}`);
  console.log(`  Started      : ${new Date().toISOString()}${c.reset}\n`);

  const startMs = Date.now();

  try {
    await testInfrastructure();
    await testAuthentication();
    await testUserManagement();
    await testProperties();
    await testTenants();
    await testTransactions();
    await testAnalytics();
    await testVerifications();
    await testMaintenance();
    await testCommunities();
    await testNotifications();
    await testAuditLogs();
    await testSettings();
    await testSuperAdmin();
    await testPublicEndpoints();
    await testSecurity();
    await testBookings();
    await testNoSQLAndRateLimits();
  } catch (fatalErr) {
    console.error(`\n${c.red}${c.bold}FATAL ERROR:${c.reset}`, fatalErr);
  }

  const elapsed = ((Date.now() - startMs) / 1000).toFixed(2);

  // ── Summary ──────────────────────────────────────────────────────────────
  const total = passCount + failCount + skipCount;
  console.log(`\n${c.bold}${'─'.repeat(56)}${c.reset}`);
  console.log(`${c.bold}  RESULTS  –  ${total} tests in ${elapsed}s${c.reset}`);
  console.log(`${c.green}  ✓ Passed : ${passCount}${c.reset}`);
  console.log(`${c.red}  ✗ Failed : ${failCount}${c.reset}`);
  console.log(`${c.yellow}  ⊘ Skipped: ${skipCount}${c.reset}`);
  console.log(`${'─'.repeat(56)}`);

  if (failCount > 0) {
    console.log(`\n${c.bold}${c.red}Failed Tests:${c.reset}`);
    state.results
      .filter(r => r.passed === false)
      .forEach(r => {
        console.log(`  ${c.red}✗${c.reset} [${r.suite}] ${r.name}`);
        if (r.note) console.log(`    ${c.grey}↳ ${r.note}${c.reset}`);
      });
  }

  if (skipCount > 0) {
    console.log(`\n${c.bold}${c.yellow}Skipped Tests:${c.reset}`);
    state.results
      .filter(r => r.passed === null)
      .forEach(r => {
        console.log(`  ${c.yellow}⊘${c.reset} [${r.suite}] ${r.name} ${c.grey}(${r.note})${c.reset}`);
      });
  }

  const icon = failCount === 0 ? `${c.green}✓ ALL TESTS PASSED${c.reset}` : `${c.red}✗ SOME TESTS FAILED${c.reset}`;
  console.log(`\n  ${icon}\n`);

  process.exit(failCount > 0 ? 1 : 0);
}

run().catch(err => {
  console.error('Unhandled error:', err);
  process.exit(1);
});
