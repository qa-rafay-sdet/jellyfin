import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { env } from '../../config/env';

// These tests need a logged-out browser, so they skip the saved session.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  test('JF-01 valid user can sign in', async ({ page }) => {
    await loginPage.login(env.username, env.password);

    await expect(page).toHaveURL(/#\/home/);
    await expect(loginPage.signInButton).toBeHidden();
  });

  test('JF-02 wrong password shows an error and stays on login', async ({ page }) => {
    await loginPage.login(env.username, 'wrong-password-123');

    await expect(loginPage.errorMessage).toBeVisible();
    await expect(page).toHaveURL(/#\/login/);
  });

  test('JF-03 empty form is blocked by required username', async ({ page }) => {
    await loginPage.signInButton.click();

    const message = await loginPage.username.evaluate(
      (el: HTMLInputElement) => el.validationMessage,
    );
    expect(message).not.toBe('');
    await expect(page).toHaveURL(/#\/login/);
  });
});
