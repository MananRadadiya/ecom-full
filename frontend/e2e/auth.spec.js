const { test, expect } = require('@playwright/test');

test.describe('Authentication Flow', () => {
  test('should load the homepage and navigate to login', async ({ page }) => {
    // Go to the main app URL (assuming it runs on localhost:3000 during e2e)
    await page.goto('http://localhost:3000/');
    
    // Check if the page title is present
    await expect(page).toHaveTitle(/Grocery E-Commerce/i);

    // Look for a login link/button in the header
    const loginLink = page.locator('a[href="/login"], a[href="/auth/login"]');
    if (await loginLink.count() > 0) {
      await loginLink.first().click();
      await expect(page).toHaveURL(/.*login/);
      // Wait for login form
      await expect(page.locator('input[type="email"]')).toBeVisible();
    }
  });
});
