// @ts-check
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  // Test directory
  testDir: './tests/e2e',

  // Global timeout per test
  timeout: 45_000,

  // Expect assertion timeout
  expect: { timeout: 8_000 },

  // Run tests sequentially within each file (avoids auth collisions)
  fullyParallel: false,

  // Retry on failure - 1 retry locally to handle transient timeouts/server load
  retries: process.env.CI ? 2 : 1,

  // 1 worker to prevent system overload and Vite timeouts locally
  workers: 1,

  // Reporter
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],

  // Shared settings
  use: {
    baseURL: 'http://localhost:3000',

    // Record traces on first failure for debugging
    trace: 'on-first-retry',

    // Screenshot on failure
    screenshot: 'only-on-failure',

    // Keep browser cookies between navigations in a test
    // (each test gets a fresh context by default, which clears cookies)
    // Override per test when you need a shared session.
    headless: true,

    // Viewport
    viewport: { width: 1280, height: 800 },

    // Navigation timeout
    navigationTimeout: 30_000,
  },

  // Run your frontend dev server before the tests
  webServer: {
    command: 'npm run dev',
    port: 3000,
    reuseExistingServer: true,   // Don't spin up a new one if already running
    timeout: 60_000,
  },

  // Projects — run in Chromium only by default for speed
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
    // Uncomment to test more browsers:
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
  ],
});
