import { test, expect } from '@playwright/test';

test.describe('Authentication Flows (E2E with test.db)', () => {
  test.beforeEach(async ({ page }) => {
    // Clear cookies/storage before each test
    await page.context().clearCookies();
  });

  test('1. Valid Login: signs in with seeded parent account and verifies session', async ({ page }) => {
    await page.goto('/login');

    // Fill credentials
    await page.locator('#email').fill('parent1@ottodot.com');
    await page.locator('#password').fill('password123');
    await page.locator('button[type="submit"]').click();

    // Assert redirection to home page
    await expect(page).toHaveURL('/');

    // Assert session info displayed in navbar / session badge
    await expect(page.locator('.user-name')).toContainText('Sarah Tan (Parent 1)');
    await expect(page.locator('.badge-parent').first()).toContainText('PARENT');
  });

  test('2. Invalid Login: shows error alert on incorrect credentials', async ({ page }) => {
    await page.goto('/login');

    await page.locator('#email').fill('parent1@ottodot.com');
    await page.locator('#password').fill('wrongpassword123');
    await page.locator('button[type="submit"]').click();

    // Assert error alert appears with friendly message
    const errorAlert = page.locator('.alert-error');
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText('Invalid email or password');
  });

  test('3. Quick Demo Switcher: logs in with 1-click admin account button', async ({ page }) => {
    await page.goto('/login');

    // Click Admin 1-Click login button
    await page.locator('button.quick-btn', { hasText: 'Admin Account' }).click();

    // Assert redirection and Admin badge
    await expect(page).toHaveURL('/');
    await expect(page.locator('.user-name')).toContainText('Admin Ottodot');
    await expect(page.locator('.badge-admin').first()).toContainText('ADMIN');
    await expect(page.locator('text=View Admin Roster')).toBeVisible();
  });

  test('4. User Signup Flow: creates new user in test.db and enters authenticated session', async ({ page }) => {
    const randomSuffix = Math.floor(Math.random() * 100000);
    const newEmail = `parent_${randomSuffix}@test.com`;
    const newName = `Test Parent ${randomSuffix}`;

    await page.goto('/signup');

    // Fill signup form
    await page.locator('#name').fill(newName);
    await page.locator('#email').fill(newEmail);
    await page.locator('#password').fill('securepassword123');

    // Submit
    await page.locator('button[type="submit"]').click();

    // Should redirect to home (auto-login) or login with registered param
    await page.waitForURL((url) => url.pathname === '/' || url.pathname === '/login');

    if (page.url().includes('/login')) {
      await expect(page.locator('.alert-success')).toBeVisible();
      // Perform login with new credentials
      await page.locator('#email').fill(newEmail);
      await page.locator('#password').fill('securepassword123');
      await page.locator('button[type="submit"]').click();
      await expect(page).toHaveURL('/');
    }

    // Verify authenticated user profile in navbar
    await expect(page.locator('.user-name')).toContainText(newName);
  });

  test('5. Form Validation: rejects passwords shorter than 6 characters on signup', async ({ page }) => {
    await page.goto('/signup');

    await page.locator('#name').fill('Short Password User');
    await page.locator('#email').fill('short@test.com');
    await page.locator('#password').fill('123');
    await page.locator('button[type="submit"]').click();

    // Assert client validation error
    const errorAlert = page.locator('.alert-error');
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText('Password must be at least 6 characters long.');
  });

  test('6. Sign Out Flow: terminates session cleanly', async ({ page }) => {
    // First login
    await page.goto('/login');
    await page.locator('#email').fill('parent2@ottodot.com');
    await page.locator('#password').fill('password123');
    await page.locator('button[type="submit"]').click();

    await expect(page).toHaveURL('/');
    await expect(page.locator('.user-name')).toContainText('David Lim (Parent 2)');

    // Click Sign Out
    await page.locator('button', { hasText: 'Sign Out' }).first().click();

    // Verify redirected back to login page
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('.auth-title')).toContainText('Welcome Back');
  });
});
