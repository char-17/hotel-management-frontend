import { type Page } from '@playwright/test';
import { test, expect, loginAsAdmin, localDate } from './support/fixtures';
import { ManageTablePage } from './pages/manage-table.page';

/**
 * Reservations E2E — a booking made on the screen with a guest and a room, then taken through the
 * front desk. Requires the backend on :8081 (dev profile).
 * A stay that was checked in keeps its records (a checked-in reservation and an invoice cannot be
 * deleted), so this test leaves them in the development database.
 */
const reservationsTable = (page: Page) =>
  new ManageTablePage(page, 'reservation', '/dashboard/manager/manage-reservations');

test.describe('Manage Reservations', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('a booking made on screen goes through check-in and check-out', async ({ page, api, tag }) => {
    const room = await api.createRoom(tag);
    await api.createGuest(tag);
    const table = reservationsTable(page);
    await table.open();

    await table.add();
    await table.choice('guest').selectOption({ label: `${tag} Test` });
    await table.choice('room').selectOption({ label: `${tag} · DOUBLE · up to 2` });
    /* From today, because check-in is only possible during the stay */
    await table.field('checkInDate').fill(localDate());
    await table.field('checkOutDate').fill(localDate(2));
    await table.field('numberOfGuests').fill('2');
    await table.save();

    const row = table.row(tag);
    await expect(row).toContainText(`${tag} Test`);
    await expect(row).toContainText('PENDING');

    for (const [step, status] of [['Confirm', 'CONFIRMED'], ['Check in', 'CHECKED_IN'], ['Check out', 'CHECKED_OUT']]) {
      await row.getByRole('button', { name: 'Change status' }).click();
      await page.getByRole('menuitem', { name: step }).click();
      await expect(row).toContainText(status);
    }
    /* The front desk moved the room along: occupied at check-in, to be cleaned after check-out */
    await expect.poll(() => api.roomStatus(room)).toBe('DIRTY');
    await expect(row.getByRole('button', { name: 'Change status' })).toHaveCount(0);
  });

  test('a booking needs a room, and the message says so', async ({ page }) => {
    const table = reservationsTable(page);
    await table.open();

    await table.add();
    await table.field('checkInDate').fill('2030-01-10');
    await table.field('checkOutDate').fill('2030-01-12');
    await table.editedRow.getByRole('button', { name: 'Save reservation' }).click();

    await expect(page.locator('mat-snack-bar-container')).toContainText('room');
    await expect(table.editedRow).toHaveCount(1);
  });
});
