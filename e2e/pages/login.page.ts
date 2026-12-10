import { type Page, type Locator } from '@playwright/test';

/**
 * Page Object for the login page.
 * Encapsulates login form interactions for reuse across tests.
 */
export class LoginPage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;

  constructor(private readonly page: Page) {
    this.usernameInput = page.locator('input[formControlName="username"], input[name="username"]');
    this.passwordInput = page.locator('input[formControlName="password"], input[name="password"]');
    this.submitButton = page.locator('button[type="submit"]');
  }

  /* Navigate to the login page */
  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  /* Fill in credentials and submit */
  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }
}
