import { type Page } from '@playwright/test';
import { test, expect, loginAsAdmin } from './support/fixtures';
import { ManageTablePage } from './pages/manage-table.page';

/**
 * Rooms CRUD E2E tests — list, add, edit, cancel, delete, second page.
 * Requires the backend on :8081 (dev profile). Each test creates its own records.
 */
const roomsTable = (page: Page) => new ManageTablePage(page, 'room', '/dashboard/admin/manage-rooms');

test.describe('Manage Rooms', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('lists an existing room', async ({ page, api, tag }) => {
    await api.createRoom(tag);
    const table = roomsTable(page);
    await table.open();
    await table.goToLastPage();

    await expect(table.row(tag)).toContainText('DOUBLE');
  });

  test('adds a room that survives a reload', async ({ page, tag }) => {
    const table = roomsTable(page);
    await table.open();

    await table.add();
    await table.field('roomNumber').fill(tag);
    await table.field('roomType').fill('SUITE');
    await table.field('capacity').fill('4');
    await table.field('roomPrice').fill('299');
    await table.save();

    await table.open();
    await table.goToLastPage();
    await expect(table.row(tag)).toContainText('SUITE');
  });

  test('saves an edited price', async ({ page, api, tag }) => {
    await api.createRoom(tag);
    const table = roomsTable(page);
    await table.open();
    await table.goToLastPage();

    await table.edit(table.row(tag));
    /* Enter in a field saves the row, as in a form */
    await table.field('roomPrice').fill('151');
    await table.field('roomPrice').press('Enter');
    await expect(table.editedRow).toHaveCount(0);

    await table.open();
    await table.goToLastPage();
    await expect(table.row(tag)).toContainText('151');
  });

  test('cancel keeps the original values', async ({ page, api, tag }) => {
    await api.createRoom(tag);
    const table = roomsTable(page);
    await table.open();
    await table.goToLastPage();

    await table.edit(table.row(tag));
    await table.field('roomType').fill('CHANGED');
    await table.cancel();

    await expect(table.editedRow).toHaveCount(0);
    await expect(table.row(tag)).toContainText('DOUBLE');
  });

  test('deletes a room after confirmation', async ({ page, api, tag }) => {
    await api.createRoom(tag);
    const table = roomsTable(page);
    await table.open();
    await table.goToLastPage();

    await table.delete(table.row(tag));
    await expect(table.row(tag)).toHaveCount(0);

    await table.open();
    await table.goToLastPage();
    await expect(table.row(tag)).toHaveCount(0);
  });

  test('edit and delete on the second page act on the clicked room', async ({ page, api, tag }) => {
    const rooms = await api.createRooms(tag, 6);
    const last = rooms[rooms.length - 1];
    const table = roomsTable(page);
    await table.open();
    await table.goToLastPage();

    await table.edit(table.row(last.roomNumber));
    await expect(table.field('roomNumber')).toHaveValue(last.roomNumber);
    await table.cancel();

    /* The question names the room as people know it, and its id */
    const dialog = await table.askDelete(table.row(last.roomNumber));
    await expect(dialog).toContainText(`room ${last.roomNumber} (#${last.id})?`);
  });

  test('adding from the second page creates a room and keeps the others', async ({ page, api, tag }) => {
    const rooms = await api.createRooms(tag, 6);
    const table = roomsTable(page);
    await table.open();
    await table.goToLastPage();

    await table.add();
    await table.field('roomNumber').fill(`${tag}-new`);
    await table.field('roomType').fill('SUITE');
    await table.save();

    const expected = [...rooms.map((room) => room.roomNumber), `${tag}-new`];
    await expect.poll(() => api.roomNumbers(tag)).toEqual(expected);
  });

  test('editing another room drops the unfinished new row and saves an update', async ({ page, api, tag }) => {
    await api.createRoom(tag);
    const table = roomsTable(page);
    await table.open();
    await table.showTwentyPerPage();
    const shown = await table.rows.count();

    await table.add();
    await table.edit(table.row(tag));

    await expect(table.rows).toHaveCount(shown);
    await expect(table.field('roomNumber')).toHaveValue(tag);

    /* "Create" here would overwrite the room through its id instead of updating it */
    const saved = page.waitForRequest((request) => ['POST', 'PUT'].includes(request.method()));
    await table.field('roomPrice').fill('151');
    await table.save();
    expect((await saved).method()).toBe('PUT');
  });

  test('refreshing closes an unfinished new row', async ({ page }) => {
    const table = roomsTable(page);
    await table.open();

    await table.add();
    await page.getByRole('button', { name: 'Refresh rooms' }).click();

    await expect(table.editedRow).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Add new room' })).toBeEnabled();
  });

  test('a refused delete keeps the row and says why', async ({ page, api, tag }) => {
    const room = await api.createRoom(tag);
    await api.createReservation(room);
    const table = roomsTable(page);
    await table.open();
    await table.goToLastPage();

    await table.delete(table.row(tag));

    await expect(page.locator('mat-snack-bar-container')).toContainText(`Room ${tag} has reservations`);
    await expect(table.row(tag)).toHaveCount(1);
  });

  test('a duplicate room number is refused with the reason', async ({ page, api, tag }) => {
    await api.createRoom(tag);
    const table = roomsTable(page);
    await table.open();

    await table.add();
    await table.field('roomNumber').fill(tag);
    await table.field('roomType').fill('SUITE');
    await table.editedRow.getByRole('button', { name: 'Save room' }).click();

    await expect(page.locator('mat-snack-bar-container')).toContainText(`Room number ${tag} is already taken`);
    expect(await api.roomNumbers(tag)).toEqual([tag]);

    /* The row stays open with what was typed, so only the number has to be corrected */
    await expect(table.field('roomType')).toHaveValue('SUITE');
    await table.field('roomNumber').fill(`${tag}-b`);
    await table.save();
    expect(await api.roomNumbers(tag)).toEqual([tag, `${tag}-b`]);
  });

  test('search finds a room and the column header sorts', async ({ page, api, tag }) => {
    await api.createRooms(tag, 3);
    const table = roomsTable(page);
    await table.open();

    await table.search.fill(`${tag}-2`);
    await expect(table.rows).toHaveCount(1);
    await expect(table.row(`${tag}-2`)).toHaveCount(1);

    await table.search.fill(tag);
    await table.sortBy('Room Number');
    await table.sortBy('Room Number');
    await expect(table.rows.first()).toContainText(`${tag}-3`);
  });

  test('a missing field is named and marked', async ({ page }) => {
    const table = roomsTable(page);
    await table.open();

    await table.add();
    await table.field('roomType').fill('SUITE');
    await table.editedRow.getByRole('button', { name: 'Save room' }).click();

    await expect(page.locator('mat-snack-bar-container')).toContainText('room number');
    await expect(table.field('roomNumber')).toHaveClass(/ng-invalid/);
  });
});
