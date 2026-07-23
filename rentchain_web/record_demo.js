const { chromium } = require('playwright');

(async () => {
  console.log('Starting dark mode demo recording...');
  const browser = await chromium.launch({ headless: true, slowMo: 350 });
  
  const context = await browser.newContext({
    colorScheme: 'dark',
    recordVideo: {
      dir: 'demo_video/',
      size: { width: 1280, height: 720 }
    },
    viewport: { width: 1280, height: 720 }
  });
  
  const page = await context.newPage();

  try {
    // ── 1. HOME PAGE ──
    console.log('1. Home Page...');
    await page.goto('http://localhost:3001');
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await page.waitForTimeout(3000);

    // ── 2. SEARCH AUTOCOMPLETE ──
    console.log('2. Search Autocomplete...');
    const searchInput = page.getByPlaceholder('Search title, type, features...');
    await searchInput.click();
    await page.waitForTimeout(500);
    await searchInput.pressSequentially('Apartment', { delay: 120 });
    await page.waitForTimeout(1500);

    // Click Apartment category chip
    console.log('3. Clicking Apartment category...');
    await page.getByText(/^Apartment$/).first().click();
    await page.waitForTimeout(2000);

    // ── 3. LOGIN AS TENANT ──
    console.log('4. Navigating to Login...');
    await page.goto('http://localhost:3001/login');
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await page.waitForTimeout(1500);

    // Fill agency name
    const agencyInput = page.getByPlaceholder('e.g. Realstar');
    if (await agencyInput.isVisible()) {
      await agencyInput.fill('Nyumbani');
    }

    console.log('5. Logging in as Tenant...');
    await page.getByPlaceholder('your@email.com').fill('barricadeke@gmail.com');
    await page.getByPlaceholder('Enter your password').fill('password123');
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Sign In' }).click();

    // ── 4. TENANT DASHBOARD ──
    console.log('6. Viewing Tenant Dashboard...');
    await page.waitForTimeout(5000);
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await page.waitForTimeout(2000);

    // ── 5. NAVIGATE TENANT PAGES ──
    console.log('7. Navigating to My Lease...');
    await page.locator('[data-testid="nav-my-lease"]').click();
    await page.waitForTimeout(3000);

    console.log('8. Navigating to Pay Rent...');
    await page.locator('[data-testid="nav-pay-rent"]').click();
    await page.waitForTimeout(3000);

    console.log('9. Navigating to Service Requests...');
    await page.locator('[data-testid="nav-service-requests"]').click();
    await page.waitForTimeout(3000);

    console.log('Dark mode demo recording completed successfully!');
  } catch (error) {
    console.error('Error during recording:', error);
  } finally {
    await context.close();
    await browser.close();
    console.log('Browser closed. Check frontend/demo_video/ for the .webm file.');
  }
})();
