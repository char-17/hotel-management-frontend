import { test, expect, loginAsAdmin, DEV_ADMIN } from './support/fixtures';
import { LoginPage } from './pages/login.page';
import { ManageTablePage } from './pages/manage-table.page';

/**
 * Authentication E2E tests — login flows, logout, error handling.
 * Requires backend running on :8081 with seeded admin/manager accounts.
 */
test.describe('Authentication', () => {

  test('admin can log in successfully', async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('manager can log in successfully', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('manager', 'manager123');

    await expect(page).toHaveURL(/dashboard/, { timeout: 10_000 });
  });

  test('wrong credentials show error message', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(DEV_ADMIN.username, 'wrong-password');

    /* The message must really appear — staying on /login alone would prove nothing */
    await expect(page.locator('mat-snack-bar-container')).toContainText('Incorrect username or password!');
    await expect(page).toHaveURL(/login/);
  });

  test('logout clears session and redirects', async ({ page }) => {
    await loginAsAdmin(page);

    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/login/);

    /* A protected page must be closed again after logout: a signed-out visitor is sent to sign in */
    await page.goto('/dashboard/admin/manage-rooms');
    await expect(page).toHaveURL(/login/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('a manager has no Staff section, as the API keeps staff accounts to admins', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('manager', 'manager123');
    /* Sign-in sends a manager to the manager panel */
    await expect(page).toHaveURL(/dashboard\/manager/, { timeout: 10_000 });

    await expect(page.getByRole('heading', { name: 'Manager Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Staff' })).toHaveCount(0);
  });

  test('a session the server no longer accepts leads back to the login page', async ({ page }) => {
    await loginAsAdmin(page);
    /* What is left after an hour: a stored token that still looks signed in but is refused */
    await page.evaluate(() => {
      const [header, body] = localStorage.getItem('authToken')!.split('.');
      localStorage.setItem('authToken', `${header}.${body}.no-longer-valid`);
    });

    await page.goto('/dashboard/admin/manage-rooms');

    await expect(page).toHaveURL(/login/);
  });

  test('an administrator is told why their own account cannot be deleted', async ({ page, api }) => {
    await loginAsAdmin(page);
    const table = new ManageTablePage(page, 'user', '/dashboard/admin/manage-users');
    await table.open();

    await table.delete(table.row('admin@hotel.local'));

    await expect(page.locator('mat-snack-bar-container')).toContainText('You cannot delete your own account');
    await expect(table.row('admin@hotel.local')).toHaveCount(1);
    expect((await api.signIn(DEV_ADMIN.username, DEV_ADMIN.password)).loginStatus).toBe(true);
  });

  test('an administrator creates an account with its role on the user screen', async ({ page, api, tag }) => {
    await loginAsAdmin(page);
    const table = new ManageTablePage(page, 'user', '/dashboard/admin/manage-users');
    await table.open();

    await table.add();
    /* The username cell of a new row holds two inputs: the name first, then the password */
    await table.field('username').first().fill(tag);
    await table.editedRow.getByLabel('Password').fill('throwaway-123');
    await table.field('firstName').fill('Eleni');
    await table.field('lastName').fill('Test');
    await table.field('email').fill('eleni@example.test');
    await table.choice('role').selectOption({ label: 'Manager' });
    await table.save();

    expect(await api.signIn(tag, 'throwaway-123')).toMatchObject({ loginStatus: true, role: 'manager' });
  });

  test('an account without gender or birth date can be saved', async ({ page }) => {
    await loginAsAdmin(page);
    const table = new ManageTablePage(page, 'user', '/dashboard/admin/manage-users');
    await table.open();

    /* The seeded manager has neither; saving it used to be refused */
    await table.edit(table.row('manager@hotel.local'));
    await table.save();

    await expect(table.row('manager@hotel.local')).toContainText('Manager');
  });
});

test.describe('Sign up', () => {
  /* In a time zone ahead of UTC a careless conversion moves a date to the previous day */
  test.use({ timezoneId: 'Europe/Athens' });

  test('creates a client account and leads to the login page', async ({ page, api, tag }) => {
    await page.goto('/register');
    await page.getByLabel('First Name').fill('Nikos');
    await page.getByLabel('Last Name').fill('Test');
    await page.getByLabel('Username').fill(tag);
    await page.getByLabel('Password').fill('throwaway-123');
    await page.getByLabel('Email').fill('nikos@example.test');
    await page.getByLabel('Gender').click();
    await page.getByRole('option', { name: /^Male/ }).click();
    await page.getByLabel('Date of Birth').fill('1/15/1990');
    await page.getByRole('button', { name: 'Sign Up' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Registered Successfully');
    await dialog.getByRole('button', { name: 'OK' }).click();
    await expect(page).toHaveURL(/login/);

    /* Self-registration grants no access to hotel data: CLIENT (role 4) */
    expect(await api.findUser(tag)).toMatchObject({ role: 4, dateOfBirth: '1990-01-15' });
  });
});
