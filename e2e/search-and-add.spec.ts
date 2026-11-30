/** Flow 1: search the dictionary and add meanings. */
import { expect, test } from './support/fixtures.js';

test('an inflected form finds the verb; add two meanings with tags and one as known', async ({
	page,
	user
}) => {
	void user;
	await page.goto('/');
	const search = page.getByRole('searchbox', { name: 'Search' });
	await search.fill('fuhr');
	await search.press('Enter');
	await expect(page).toHaveURL(/\/search\?q=fuhr$/);

	const fahren = page.getByRole('article').filter({ hasText: /^\s*fahren\s+verb/ });
	await expect(fahren).toHaveCount(1);

	await fahren.getByRole('group', { name: 'Meaning 1' }).getByText('Study').click();
	await fahren.getByRole('group', { name: 'Meaning 2' }).getByText('Study').click();
	await fahren.getByRole('group', { name: 'Meaning 3' }).getByText('Known').click();
	await fahren.getByLabel('Tags').fill('travel, e2e');
	await fahren.getByRole('button', { name: 'Add 3 meanings' }).click();

	await expect(page).toHaveURL(/\/words\/\d+\?added=3$/);
	await expect(page.getByRole('status')).toHaveText('Added 3 meanings.');
	const meanings = page
		.locator('section', { has: page.getByRole('heading', { name: 'Meanings', exact: true }) })
		.getByRole('article');
	await expect(meanings).toHaveCount(3);
	const statuses = meanings.getByRole('combobox', { name: 'Deck status' });
	await expect(statuses.nth(0)).toHaveValue('studying');
	await expect(statuses.nth(1)).toHaveValue('studying');
	await expect(statuses.nth(2)).toHaveValue('known');
	for (const meaning of await meanings.all()) {
		await expect(meaning.getByRole('listitem').filter({ hasText: /^travel$/ })).toBeVisible();
		await expect(meaning.getByRole('listitem').filter({ hasText: /^e2e$/ })).toBeVisible();
	}

	// Home counts the two studying meanings and the known one.
	await page.goto('/');
	await expect(page.getByText('2 studying · 1 known')).toBeVisible();

	// Searching again shows the word in the collection.
	await page.goto('/search?q=fahren');
	await expect(page.getByRole('heading', { name: 'In your collection' })).toBeVisible();
});

test('umlauts are optional: fuer finds für', async ({ page, user }) => {
	void user;
	await page.goto('/search?q=fuer');
	await expect(
		page.getByRole('article').filter({ hasText: /^\s*für\s+preposition/ })
	).toBeVisible();
});
