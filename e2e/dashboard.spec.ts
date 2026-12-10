import { test, expect, loginAsAdmin } from './support/fixtures';

/**
 * Dashboard E2E tests — navigation to manage pages.
 * Requires backend running on :8081.
 */
test.describe('Dashboard', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('admin dashboard loads', async ({ page }) => {
    /* Dashboard page should contain navigation or stat elements */
    await expect(page.locator('body')).toContainText(/dashboard|welcome|manage/i);
  });

  test('navigate to manage-rooms', async ({ page }) => {
    await page.goto('/dashboard/admin/manage-rooms');
    /* The page heading is the one element that names the screen unambiguously */
    await expect(page.getByRole('heading', { name: /Room Management/ })).toBeVisible({ timeout: 10_000 });
  });

  test('navigate to manage-users', async ({ page }) => {
    await page.goto('/dashboard/admin/manage-users');
    await expect(page.getByRole('heading', { name: /User Management/ })).toBeVisible({ timeout: 10_000 });
  });
});
