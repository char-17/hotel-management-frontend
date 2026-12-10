import { test, expect, loginAsAdmin } from './support/fixtures';
import { ManageTablePage } from './pages/manage-table.page';

/**
 * Staff table E2E — adding a staff member creates a real account.
 * Requires backend running on :8081 with seeded admin/manager accounts.
 */
test.describe('Staff', () => {

  test('a staff member added in the table can sign in', async ({ page, api, tag }) => {
    await loginAsAdmin(page);
    const staff = new ManageTablePage(page, 'staff', '/dashboard/manager/manage-staff');
    await staff.open();

    await staff.add();
    await staff.field('firstName').fill('Maria');
    await staff.field('lastName').fill('Test');
    /* The username cell of a new row holds two inputs: the name first, then the password */
    await staff.field('username').first().fill(tag);
    await staff.editedRow.getByLabel('Password').fill('throwaway-123');
    await staff.field('email').fill('maria@example.test');
    await staff.save();

    expect(await api.signIn(tag, 'throwaway-123')).toMatchObject({ loginStatus: true, role: 'staff' });
  });

  test('a new staff member cannot be saved without a password', async ({ page, api, tag }) => {
    await loginAsAdmin(page);
    const staff = new ManageTablePage(page, 'staff', '/dashboard/manager/manage-staff');
    await staff.open();

    await staff.add();
    await staff.field('firstName').fill('Maria');
    await staff.field('lastName').fill('Test');
    await staff.field('username').first().fill(tag);
    await staff.field('email').fill('maria@example.test');
    await staff.editedRow.getByRole('button', { name: 'Save staff' }).click();

    await expect(page.locator('mat-snack-bar-container')).toContainText('Please fix validation errors: password');
    await expect(staff.editedRow).toHaveCount(1);
    expect(await api.findUser(tag)).toBeUndefined();
  });
});
