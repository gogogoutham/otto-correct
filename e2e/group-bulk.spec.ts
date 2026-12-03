/** Bulk actions on group and prefix pages (#11). */
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures.js';

const loadStarterGroups = async (page: Page) => {
	await page.goto('/groups');
	await page.getByRole('button', { name: 'Load starter groups' }).click();
	await expect(page.getByRole('status')).toContainText(/Added \d+ groups/);
};

test('group page: mark two greyed-out members known, then move every member to studying', async ({
	page,
	user
}) => {
	void user;
	await loadStarterGroups(page);
	await page.getByRole('link', { name: /^to \(a place\)/ }).click();
	const row = (word: string) =>
		page
			.getByRole('row')
			.filter({ has: page.getByRole('link', { name: new RegExp(`^${word}\\b`) }) });

	await page.getByRole('checkbox', { name: /^Select nach\b/ }).check();
	await page.getByRole('checkbox', { name: /^Select zu\b/ }).check();
	await expect(page.getByText('2 selected')).toBeVisible();
	await page.getByRole('combobox', { name: 'Bulk action' }).selectOption('known');
	await page.getByRole('button', { name: 'Apply' }).click();
	await expect(page.getByRole('status')).toHaveText(
		'2 meanings marked known. to (a place) now has a card.'
	);
	for (const word of ['nach', 'zu']) {
		await expect(row(word)).toContainText('known');
		await expect(row(word)).not.toContainText('not yet encountered');
	}
	await expect(row('in')).toContainText('not yet encountered');
	await page.reload();
	await expect(page.getByText(/Has a card since/)).toBeVisible();

	// Select all: the rest join the deck; the known ones become studying again.
	await page.getByRole('checkbox', { name: 'Select all' }).check();
	await expect(page.getByText('5 selected')).toBeVisible();
	await page.getByRole('combobox', { name: 'Bulk action' }).selectOption('studying');
	await page.getByRole('button', { name: 'Apply' }).click();
	await expect(page.getByRole('status')).toContainText('5 meanings');
	await expect(page.getByText('not yet encountered')).toHaveCount(0);
	await expect(page.getByRole('row').filter({ hasText: /^\s*known/ })).toHaveCount(0);

	await page.goto('/');
	await expect(page.getByText('5 studying · 0 known')).toBeVisible();
});

test('prefix page: one selection across the prefix meanings', async ({ page, user }) => {
	void user;
	await loadStarterGroups(page);
	await page.goto('/prefixes/ent');
	await expect(page.getByRole('heading', { level: 1, name: 'ent-' })).toBeVisible();

	// Verbs from two different meanings of ent-, in one action.
	await page.getByRole('checkbox', { name: /^Select entfernen\b/ }).check();
	await page.getByRole('checkbox', { name: /^Select entdecken\b/ }).check();
	await expect(page.getByText('2 selected')).toBeVisible();
	await page.getByRole('combobox', { name: 'Bulk action' }).selectOption('known');
	await page.getByRole('button', { name: 'Apply' }).click();
	await expect(page.getByRole('status')).toContainText('2 meanings marked known.');
	const verb = (word: string) =>
		page.getByRole('listitem').filter({ has: page.getByRole('link', { name: word }) });
	await expect(verb('entfernen')).toContainText('known');
	await expect(verb('entdecken')).toContainText('known');
	await expect(verb('entkommen')).toContainText('add to deck');

	await page.getByRole('checkbox', { name: 'Select all verbs below' }).check();
	await page.getByRole('combobox', { name: 'Bulk action' }).selectOption('studying');
	await page.getByRole('button', { name: 'Apply' }).click();
	await expect(page.getByRole('button', { name: 'add to deck' })).toHaveCount(0);
});
