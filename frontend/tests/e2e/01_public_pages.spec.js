// @ts-check
const { test, expect } = require('@playwright/test');

const BASE = 'http://localhost:3000';

test.describe('Public Pages', () => {

  test('Home page loads and shows key elements', async ({ page }) => {
    await page.goto(BASE);
    await expect(page).toHaveTitle(/rentchain/i);
    // Navbar must be present
    await expect(page.locator('nav, header')).toBeVisible();
  });

  test('Home page has a Login / Get Started link', async ({ page }) => {
    await page.goto(BASE);
    const loginLink = page.getByRole('link', { name: /login|sign in|get started/i }).first();
    await expect(loginLink).toBeVisible();
  });

  test('Privacy Policy page renders content', async ({ page }) => {
    await page.goto(`${BASE}/privacy-policy`);
    await expect(page.getByRole('heading').first()).toBeVisible();
    // Should not show a blank white page
    const bodyText = await page.locator('body').innerText();
    expect(bodyText.length).toBeGreaterThan(200);
  });

  test('Get Started page renders a form or CTA', async ({ page }) => {
    await page.goto(`${BASE}/get-started`);
    // Either redirects to login (if treating as public route that protects authenticated users)
    // or shows form elements
    const url = page.url();
    const isRedirected = url.includes('/login') || url.includes('/dashboard');
    if (!isRedirected) {
      await expect(page.locator('form, [class*=form], input, button').first()).toBeVisible();
    }
  });

  test('Navigating to unknown route redirects to home', async ({ page }) => {
    await page.goto(`${BASE}/this-page-does-not-exist-xyz`);
    // App.js redirects * → / 
    await expect(page).toHaveURL(/localhost:3000\/?$/);
  });

});
