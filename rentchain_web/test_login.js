const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));

  try {
    await page.goto('http://localhost:3001/login');
    await page.waitForTimeout(2000);

    // Fill agency name first (required when not on subdomain)
    const agencyInput = page.getByPlaceholder('e.g. Realstar');
    if (await agencyInput.isVisible()) {
      console.log('Agency input found, filling Nyumbani...');
      await agencyInput.fill('Nyumbani');
    }

    await page.getByPlaceholder('your@email.com').fill('barricadeke@gmail.com');
    await page.getByPlaceholder('Enter your password').fill('password123');
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForTimeout(5000);
    
    console.log('Final URL:', page.url());
    console.log('Page title:', await page.title());
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await browser.close();
  }
})();
