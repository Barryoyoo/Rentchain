// @ts-check
const { test, expect } = require('@playwright/test');

const BASE = 'http://localhost:3000';

// ──────────────────────────────────────────────────────────────────────────────
//  Shared login helper (uses stored auth state from global setup)
// ──────────────────────────────────────────────────────────────────────────────
async function loginAs(page, email, password) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole('button', { name: /log in|sign in|login/i }).click();
  await page.waitForURL(url => !url.toString().includes('/login'), { timeout: 20000 });
}

// ──────────────────────────────────────────────────────────────────────────────
//  SuperAdmin Dashboard
// ──────────────────────────────────────────────────────────────────────────────
test.describe('SuperAdmin Dashboard', () => {

  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'info.rentchain@gmail.com', '3973@Admin');
  });

  test('Dashboard overview loads with stat cards', async ({ page }) => {
    await expect(page).toHaveURL(/dashboard/);
    // At least one stat/metric card should be visible
    const cards = page.locator('[class*=card], [class*=stat], [class*=metric]');
    await expect(cards.first()).toBeVisible({ timeout: 10000 });
  });

  test('Sidebar navigation is present', async ({ page }) => {
    const sidebar = page.locator('aside, nav[class*=sidebar], [class*=sidebar]');
    await expect(sidebar.first()).toBeVisible();
  });

  test('SuperAdmin Companies page is accessible', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/companies`);
    await expect(page).toHaveURL(/companies/);
    // Page should not bounce back to /dashboard
    await expect(page).not.toHaveURL(/login/);
    // Should render some content
    const content = page.locator('main, [class*=content], table, [class*=card]');
    await expect(content.first()).toBeVisible({ timeout: 8000 });
  });

  test('SuperAdmin Billing page is accessible', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/billing`);
    await expect(page).toHaveURL(/billing/);
    await expect(page).not.toHaveURL(/login/);
    const content = page.locator('main, [class*=content], table, h1, h2, [class*=card]');
    await expect(content.first()).toBeVisible({ timeout: 8000 });
  });

  test('Dashboard shows a page heading or greeting', async ({ page }) => {
    const heading = page.getByRole('heading').first();
    await expect(heading).toBeVisible({ timeout: 8000 });
  });

});

// ──────────────────────────────────────────────────────────────────────────────
//  Admin Dashboard
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Agency Admin Dashboard', () => {

  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'admin@test.com', 'admin123');
  });

  test('Dashboard loads successfully', async ({ page }) => {
    await expect(page).toHaveURL(/dashboard/);
    await expect(page.locator('main, [class*=content], [class*=dashboard]').first()).toBeVisible({ timeout: 10000 });
  });

  test('Properties page renders', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/properties`);
    await expect(page).toHaveURL(/properties/);
    const content = page.locator('main, table, [class*=card], [class*=property]');
    await expect(content.first()).toBeVisible({ timeout: 8000 });
  });

  test('Tenants page renders', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/tenants`);
    await expect(page).toHaveURL(/tenants/);
    const content = page.getByTestId('tenants-page');
    await expect(content).toBeVisible({ timeout: 15000 });
  });

  test('Transactions page renders', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/transactions`);
    await expect(page).toHaveURL(/transactions/);
    const content = page.locator('main, table, [class*=card], [class*=transaction]');
    await expect(content.first()).toBeVisible({ timeout: 8000 });
  });

  test('Analytics page renders', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/analytics`);
    await expect(page).toHaveURL(/analytics/);
    const content = page.locator('main, [class*=chart], [class*=card], svg');
    await expect(content.first()).toBeVisible({ timeout: 8000 });
  });

  test('Verifications page renders', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/verifications`);
    await expect(page).toHaveURL(/verifications/);
    const content = page.locator('main, table, [class*=card]');
    await expect(content.first()).toBeVisible({ timeout: 8000 });
  });

  test('Communities page renders', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/communities`);
    await expect(page).toHaveURL(/communities/);
    const content = page.locator('main, table, [class*=card]');
    await expect(content.first()).toBeVisible({ timeout: 8000 });
  });

  test('Audit Logs page renders (admin only)', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/audit-logs`);
    await expect(page).toHaveURL(/audit-logs/);
    const content = page.locator('main, table, [class*=card]');
    await expect(content.first()).toBeVisible({ timeout: 8000 });
  });

  test('Users page renders (admin only)', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/users`);
    await expect(page).toHaveURL(/users/);
    const content = page.locator('main, table, [class*=card]');
    await expect(content.first()).toBeVisible({ timeout: 8000 });
  });

  test('Settings page renders', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/settings`);
    await expect(page).toHaveURL(/settings/);
    const content = page.locator('main, form, [class*=settings], [class*=card]');
    await expect(content.first()).toBeVisible({ timeout: 8000 });
  });

  test('Admin cannot access SuperAdmin companies route (redirected)', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/companies`);
    // Should be redirected away — back to /dashboard (not companies)
    await expect(page).not.toHaveURL(/companies/);
    await expect(page).toHaveURL(/dashboard/);
  });

  test('Admin cannot access SuperAdmin billing route (redirected)', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/billing`);
    await expect(page).not.toHaveURL(/billing/);
    await expect(page).toHaveURL(/dashboard/);
  });

});

// ──────────────────────────────────────────────────────────────────────────────
//  Tenant Dashboard
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Tenant Dashboard', () => {

  test.beforeEach(async ({ page }) => {
    // Increase navigation timeout for later-in-suite tests that may face server load
    page.setDefaultTimeout(30000);
    await loginAs(page, 'tenant1@test.com', 'tenant123');
  });

  test('Tenant reaches dashboard after login', async ({ page }) => {
    await expect(page).toHaveURL(/dashboard/);
    await expect(page.locator('main, [class*=dashboard], [class*=content]').first()).toBeVisible({ timeout: 10000 });
  });

  test('Rent page is accessible', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/rent`);
    await expect(page).toHaveURL(/rent/);
    const content = page.getByText(/Pay My Rent/i);
    await expect(content.first()).toBeVisible({ timeout: 15000 });
  });

  test('Maintenance requests page is accessible', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/maintenance`);
    await expect(page).toHaveURL(/maintenance/);
    const content = page.locator('main, [class*=card], [class*=maintenance]');
    await expect(content.first()).toBeVisible({ timeout: 8000 });
  });

  test('Tenant cannot access admin Users page (redirected)', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/users`);
    // Tenant should be bounced back away from the admin-only route
    await expect(page).not.toHaveURL(/\/dashboard\/users/);
  });

  test('Tenant cannot access SuperAdmin companies (redirected)', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/companies`);
    await expect(page).not.toHaveURL(/companies/);
  });

});
