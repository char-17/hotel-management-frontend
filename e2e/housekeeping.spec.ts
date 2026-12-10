import { type Page } from '@playwright/test';
import { test, expect, loginAsAdmin } from './support/fixtures';
import { ManageTablePage } from './pages/manage-table.page';

/**
 * Housekeeping E2E tests — editing and deleting a task, which both failed while the client misspelled
 * the task's id. Requires the backend on :8081 (dev profile).
 */
const tasksTable = (page: Page) =>
  new ManageTablePage(page, 'housekeeping task', '/dashboard/manager/manage-housekeeping');

test.describe('Manage Housekeeping', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('finishing a task on screen frees the dirty room', async ({ page, api, tag }) => {
    const room = await api.createRoom(tag, 'DIRTY');
    await api.createTask(tag, room);
    const table = tasksTable(page);
    await table.open();
    await table.goToLastPage();

    await table.edit(table.row(tag));
    /* The task's room is picked in the row and goes back to the server with the change */
    await expect(table.choice('room')).toHaveValue(/.+/);
    await table.choice('status').selectOption('COMPLETED');
    await table.save();

    await expect(table.row(tag)).toContainText('COMPLETED');
    await expect(table.row(tag)).toContainText(tag);
    await expect.poll(() => api.roomStatus(room)).toBe('AVAILABLE');
  });

  test('deletes a task after confirmation', async ({ page, api, tag }) => {
    const room = await api.createRoom(tag);
    await api.createTask(tag, room);
    const table = tasksTable(page);
    await table.open();
    await table.goToLastPage();

    await table.delete(table.row(tag));

    await expect(table.row(tag)).toHaveCount(0);
    await expect.poll(() => api.taskDescriptions(tag)).toEqual([]);
  });
});
