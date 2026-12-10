import { test, expect, loginAsAdmin } from './support/fixtures';
import type { Locator, Page } from '@playwright/test';

/**
 * The app shell draws the main menu once. Pages that added their own copy showed two headers and the
 * section menus repeated the site title — these tests keep both from coming back.
 * Requires backend running on :8081.
 */

/* `ready` is something only the page itself draws: counting earlier would pass before the page loaded */
async function expectOneMenu(page: Page, path: string, ready: Locator): Promise<void> {
  await page.goto(path);
  await expect(ready).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Hotel Management', exact: true })).toHaveCount(1);
}

test.describe('Navigation', () => {

  test('public pages show the menu once', async ({ page }) => {
    await expectOneMenu(page, '/home', page.getByRole('heading', { name: 'Welcome to Our Hotel' }));
    await expectOneMenu(page, '/login', page.getByRole('form', { name: 'Login form' }));
    await expectOneMenu(page, '/register', page.getByRole('form', { name: 'Registration form' }));
  });

  test('admin and manager pages do not repeat the site title', async ({ page }) => {
    await loginAsAdmin(page);

    await expectOneMenu(page, '/dashboard/admin', page.getByRole('heading', { name: 'Quick Access' }));
    await expectOneMenu(page, '/dashboard/manager', page.getByRole('heading', { name: 'Manager Dashboard' }));
  });

  test('a table replaces the start page instead of appearing under it', async ({ page }) => {
    await loginAsAdmin(page);

    await page.goto('/dashboard/admin/manage-rooms');
    await expect(page.getByRole('heading', { name: 'Room Management' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Quick Access' })).toHaveCount(0);

    await page.goto('/dashboard/manager/manage-guests');
    await expect(page.getByRole('heading', { name: 'Guest Management' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Manager Dashboard' })).toHaveCount(0);

    /* Back on the start page, the figures are there again */
    await page.getByRole('link', { name: 'Manager panel' }).click();
    await expect(page.getByRole('heading', { name: 'Manager Dashboard' })).toBeVisible();
  });

  test('the admin panel title leads back to the admin dashboard', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/dashboard/admin/manage-rooms');

    await page.getByRole('link', { name: 'Admin panel' }).click();

    /* It used to lead to a path that does not exist, which dropped the user on the home page */
    await expect(page).toHaveURL(/\/dashboard\/admin$/);
  });
});
