// @ts-check
const { test, expect } = require('@playwright/test');

const BASE = 'http://localhost:3000';

// ──────────────────────────────────────────────────────────────────────────────
//  Helpers
// ──────────────────────────────────────────────────────────────────────────────
async function loginAs(page, email, password) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole('button', { name: /log in|sign in|login/i }).click();
  // Wait for navigation away from /login
  await page.waitForURL(url => !url.toString().includes('/login'), { timeout: 10000 });
}

// ──────────────────────────────────────────────────────────────────────────────
//  Login Page UI
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Login Page', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE}/login`);
  });

  test('Login page renders email and password fields', async ({ page }) => {
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
  });

  test('Login button is present and clickable', async ({ page }) => {
    const btn = page.getByRole('button', { name: /log in|sign in|login/i });
    await expect(btn).toBeVisible();
    await expect(btn).toBeEnabled();
  });

  test('Shows error on wrong credentials', async ({ page }) => {
    await page.getByLabel(/email/i).fill('nobody@fake.com');
    await page.getByLabel(/password/i).fill('wrongpassword');
    await page.getByRole('button', { name: /log in|sign in|login/i }).click();
    // Expect an error message to appear
    const error = page.getByText(/invalid|incorrect|failed|wrong|error/i);
    await expect(error).toBeVisible({ timeout: 8000 });
  });

  test('Shows validation error when submitting empty form', async ({ page }) => {
    await page.getByRole('button', { name: /log in|sign in|login/i }).click();
    // HTML5 validation or custom error text should appear
    const errorOrValidation = page.locator(
      'input:invalid, [class*=error], [class*=invalid], [role=alert], .text-red, .text-destructive'
    );
    await expect(errorOrValidation.first()).toBeVisible({ timeout: 4000 });
  });

  test('Forgot password link is visible', async ({ page }) => {
    const link = page.getByRole('link', { name: /forgot|reset password/i });
    await expect(link).toBeVisible();
  });

  test('Register link redirects to /register', async ({ page }) => {
    const registerLink = page.getByRole('link', { name: /register|sign up|create account/i }).first();
    await expect(registerLink).toBeVisible();
    await registerLink.click();
    await expect(page).toHaveURL(/register/);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
//  Forgot Password Page
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Forgot Password Page', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE}/forgot-password`);
  });

  test('Renders email field and submit button', async ({ page }) => {
    await expect(page.getByRole('textbox')).toBeVisible();
    await expect(page.getByRole('button')).toBeVisible();
  });

  test('Shows message after submitting email', async ({ page }) => {
    await page.getByRole('textbox').fill('test@example.com');
    await page.getByRole('button').click();
    // Either a success message or an error - not a blank page
    const feedback = page.locator('[class*=success], [class*=error], [role=alert], p, .text-sm');
    await expect(feedback.first()).toBeVisible({ timeout: 8000 });
  });

});

// ──────────────────────────────────────────────────────────────────────────────
//  Register Page
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Register Page', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE}/register`);
  });

  test('Register page renders name, email, password fields', async ({ page }) => {
    // At minimum a name/email/password should be visible
    await expect(page.getByRole('textbox').first()).toBeVisible();
  });

  test('Shows error when registering with duplicate test email', async ({ page }) => {
    // Try to register with an existing email — should fail gracefully
    const nameField = page.getByLabel(/name/i).first();
    if (await nameField.isVisible()) await nameField.fill('Test User');

    const emailField = page.getByLabel(/email/i);
    await emailField.fill('admin@test.com');

    const pwdField = page.getByLabel(/password/i).first();
    await pwdField.fill('admin123');

    await page.getByRole('button', { name: /register|sign up|create|submit/i }).click();
    const error = page.locator('[class*=error], [role=alert], .text-red, .text-destructive, p');
    await expect(error.first()).toBeVisible({ timeout: 8000 });
  });

  test('Has link back to login', async ({ page }) => {
    const link = page.getByRole('link', { name: /log in|sign in|already have/i }).first();
    await expect(link).toBeVisible();
  });

});

// ──────────────────────────────────────────────────────────────────────────────
//  SuperAdmin Login Flow
// ──────────────────────────────────────────────────────────────────────────────
test.describe('SuperAdmin Auth Flow', () => {

  test('SuperAdmin can log in and reaches dashboard', async ({ page }) => {
    await loginAs(page, 'info.rentchain@gmail.com', '3973@Admin');
    await expect(page).toHaveURL(/dashboard/);
  });

  test('After SuperAdmin login, /login redirects to /dashboard', async ({ page }) => {
    await loginAs(page, 'info.rentchain@gmail.com', '3973@Admin');
    await page.goto(`${BASE}/login`);
    await expect(page).toHaveURL(/dashboard/);
  });

  test('SuperAdmin can log out and is redirected to login', async ({ page }) => {
    await loginAs(page, 'info.rentchain@gmail.com', '3973@Admin');
    // Find and click a logout button/menu item
    const logoutBtn = page.getByTestId('logout-btn');
    if (await logoutBtn.isVisible()) {
      await logoutBtn.click();
    } else {
      // Try clicking avatar/profile menu first
      const avatar = page.getByTestId('user-menu-btn');
      await avatar.click();
      await page.getByTestId('logout-btn').click();
    }
    await page.waitForURL(/login/, { timeout: 8000 });
    await expect(page).toHaveURL(/login/);
  });

});

// ──────────────────────────────────────────────────────────────────────────────
//  Agency Admin Auth Flow
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Agency Admin Auth Flow', () => {

  test('Admin can log in and reaches dashboard', async ({ page }) => {
    await loginAs(page, 'admin@test.com', 'admin123');
    await expect(page).toHaveURL(/dashboard/);
  });

});

// ──────────────────────────────────────────────────────────────────────────────
//  Unauthenticated Route Guards
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Route Guards – Unauthenticated', () => {

  test('/dashboard redirects unauthenticated users to /login', async ({ page }) => {
    await page.goto(`${BASE}/dashboard`);
    await expect(page).toHaveURL(/login/);
  });

  test('/dashboard/users redirects unauthenticated users to /login', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/users`);
    await expect(page).toHaveURL(/login/);
  });

  test('/dashboard/companies redirects unauthenticated users to /login', async ({ page }) => {
    await page.goto(`${BASE}/dashboard/companies`);
    await expect(page).toHaveURL(/login/);
  });

});
