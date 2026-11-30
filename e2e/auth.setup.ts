/** Logs in through the login form once and saves the session for specs that reuse it. */
import { expect, test as setup } from '@playwright/test';
import { STORAGE_STATE, TEST_USER } from './support/env.js';

setup('log in', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(/\/login$/);
	await page.getByLabel('Username').fill(TEST_USER.username);
	await page.getByLabel('Password').fill(TEST_USER.password);
	await page.getByRole('button', { name: 'Log in' }).click();
	await expect(page.getByRole('heading', { name: `Hallo, ${TEST_USER.username}` })).toBeVisible();
	await page.context().storageState({ path: STORAGE_STATE });
});
