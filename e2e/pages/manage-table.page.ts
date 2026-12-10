import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Page Object for the manage-* CRUD table pages.
 * Buttons are found by their accessible names, cells by the Material column class.
 */
export class ManageTablePage {
  constructor(
    private readonly page: Page,
    private readonly entity: 'room' | 'guest' | 'staff' | 'user' | 'housekeeping task' | 'reservation',
    private readonly url: string,
  ) {}

  /* Open the page and wait until the data has arrived (the table stays hidden while loading) */
  async open(): Promise<void> {
    await this.page.goto(this.url);
    await expect(this.page.locator('table[mat-table]')).toBeVisible({ timeout: 15_000 });
  }

  get rows(): Locator {
    return this.page.locator('tr[mat-row]');
  }

  row(text: string): Locator {
    return this.rows.filter({ hasText: text });
  }

  /* Needed when a test has to see a record and the "+" row, which always opens on the first page */
  async showTwentyPerPage(): Promise<void> {
    /* Opened from the keyboard: Material lays a touch target over the select that swallows clicks */
    await this.page.getByRole('combobox', { name: 'Items per page' }).press('Enter');
    await this.page.getByRole('option', { name: '20' }).click();
  }

  /* The row in edit mode is the only one that holds inputs */
  get editedRow(): Locator {
    return this.page.locator('tr[mat-row]').filter({ has: this.page.locator('input') });
  }

  field(column: string): Locator {
    return this.editedRow.locator(`.mat-column-${column} input`);
  }

  /* Statuses, roles and linked records are picked from a list */
  choice(column: string): Locator {
    return this.editedRow.locator(`.mat-column-${column} select`);
  }

  get search(): Locator {
    return this.page.getByRole('searchbox');
  }

  async sortBy(header: string): Promise<void> {
    await this.page.getByRole('columnheader', { name: header }).click();
  }

  async add(): Promise<void> {
    await this.page.getByRole('button', { name: `Add new ${this.entity}` }).click();
  }

  async edit(row: Locator): Promise<void> {
    await row.getByRole('button', { name: `Edit ${this.entity}` }).click();
  }

  /* Saving ends edit mode only after the backend has accepted the change */
  async save(): Promise<void> {
    await this.editedRow.getByRole('button', { name: `Save ${this.entity}` }).click();
    await expect(this.editedRow).toHaveCount(0);
  }

  async cancel(): Promise<void> {
    await this.editedRow.getByRole('button', { name: 'Cancel editing' }).click();
  }

  /* Opens the confirmation dialog and returns it, so a test can read it before answering */
  async askDelete(row: Locator): Promise<Locator> {
    await row.getByRole('button', { name: `Delete ${this.entity}` }).click();
    return this.page.getByRole('dialog');
  }

  async delete(row: Locator): Promise<void> {
    const dialog = await this.askDelete(row);
    await dialog.getByRole('button', { name: 'Delete' }).click();
  }

  /* The newest records are listed last and the table shows five per page */
  async goToLastPage(): Promise<void> {
    const lastPage = this.page.getByRole('button', { name: 'Last page' });
    if (await lastPage.isEnabled()) {
      await lastPage.click();
    }
  }
}
