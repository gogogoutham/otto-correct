/** The shared, logged-in test account (see auth.setup.ts) reaches Home. */
import { expect, test } from '@playwright/test';
import { STORAGE_STATE, TEST_USER } from './support/env.js';

test.use({ storageState: STORAGE_STATE });

test('logged in, Home shows both entry points', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: `Hallo, ${TEST_USER.username}` })).toBeVisible();
	const main = page.getByRole('main');
	await expect(main.getByRole('link', { name: /^New cards/ })).toBeVisible();
	await expect(main.getByRole('link', { name: /^Review/ })).toBeVisible();
});

test('logged out, any page asks to log in', async ({ browser }) => {
	const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
	const page = await context.newPage();
	await page.goto('/review');
	await expect(page).toHaveURL(/\/login\?next=%2Freview$/);
	await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
	await context.close();
});
