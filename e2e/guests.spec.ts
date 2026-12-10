import { type Page } from '@playwright/test';
import { test, expect, loginAsAdmin } from './support/fixtures';
import { ManageTablePage } from './pages/manage-table.page';

/**
 * Guests CRUD E2E tests — add, edit, delete.
 * Requires the backend on :8081 (dev profile). Each test creates its own records.
 */
const guestsTable = (page: Page) => new ManageTablePage(page, 'guest', '/dashboard/manager/manage-guests');

test.describe('Manage Guests', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('adds a guest that survives a reload', async ({ page, tag }) => {
    const table = guestsTable(page);
    await table.open();

    await table.add();
    await table.field('firstName').fill('Maria');
    await table.field('lastName').fill(tag);
    await table.field('email').fill('maria@example.test');
    await table.field('phone').fill('2101234567');
    await table.save();

    await table.open();
    await table.goToLastPage();
    await expect(table.row(tag)).toContainText('maria@example.test');
  });

  test('saves an edited phone number', async ({ page, api, tag }) => {
    await api.createGuest(tag);
    const table = guestsTable(page);
    await table.open();
    await table.goToLastPage();

    await table.edit(table.row(tag));
    await table.field('phone').fill('2109999999');
    await table.save();

    await table.open();
    await table.goToLastPage();
    await expect(table.row(tag)).toContainText('2109999999');
  });

  test('deletes a guest after confirmation', async ({ page, api, tag }) => {
    await api.createGuest(tag);
    const table = guestsTable(page);
    await table.open();
    await table.goToLastPage();

    await table.delete(table.row(tag));
    await expect(table.row(tag)).toHaveCount(0);
  });
});
