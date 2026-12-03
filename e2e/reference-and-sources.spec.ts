/** Reference tables (#12), the attribution page (#13) and example sources (#14). */
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures.js';

const noSidewaysScroll = (page: Page) =>
	page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('reference tables: index, every page, and no sideways page scroll', async ({ page, user }) => {
	void user;
	await page.goto('/');
	// The footer link is there on every viewport (the header link only from sm up).
	await page.getByRole('contentinfo').getByRole('link', { name: 'Reference tables' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Reference' })).toBeVisible();

	const pages = [
		{ title: 'Pronouns', cell: 'mich' },
		{ title: 'Articles', cell: 'dem' },
		{ title: 'Adjective endings', cell: '-em gutem Wein' },
		{ title: 'Numbers', cell: 'zwanzig' }
	];
	for (const p of pages) {
		await page.goto('/reference');
		await page.getByRole('link', { name: new RegExp(`^${p.title}`) }).click();
		await expect(page.getByRole('heading', { level: 1, name: p.title })).toBeVisible();
		await expect(page.getByRole('cell', { name: p.cell, exact: true }).first()).toBeVisible();
		const tables = page.getByRole('navigation', { name: 'Reference tables' });
		await expect(tables.getByRole('link', { name: p.title })).toHaveAttribute(
			'aria-current',
			'page'
		);
		expect(await noSidewaysScroll(page)).toBe(true);
	}
});

test('sources and licences: public, linked from the login page', async ({ browser }) => {
	const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
	const page = await context.newPage();
	await page.goto('/login');
	await page.getByRole('link', { name: 'Sources and licences' }).click();
	await expect(page).toHaveURL(/\/about$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Sources and licences' })).toBeVisible();
	for (const id of ['tatoeba', 'ai', 'yours', 'wordbank'])
		await expect(page.locator(`section#${id}`)).toBeVisible();
	await expect(page.getByRole('link', { name: /CC BY-SA/ }).first()).toBeVisible();
	await context.close();
});

test('every example says where it came from, on the word page and the card back', async ({
	page,
	seed
}) => {
	// This sense has no Wiktionary example, so it gets the word's Tatoeba sentences.
	await seed.add({ headword: 'Bank', pos: 'noun', plural: 'Bänke' });
	await page.goto('/search?q=Bank');
	await page
		.locator('section', { has: page.getByRole('heading', { name: 'In your collection' }) })
		.getByRole('link')
		.first()
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Bank');

	// Tatoeba sentences link to tatoeba.org in a new tab.
	const tatoeba = page.locator('a[data-source="tatoeba"]').first();
	await expect(tatoeba).toHaveText('Tatoeba');
	await expect(tatoeba).toHaveAttribute(
		'href',
		/^https:\/\/tatoeba\.org\/en\/sentences\/show\/\d+$/
	);
	await expect(tatoeba).toHaveAttribute('target', '_blank');

	// An example you add is marked yours and links to its section of the about page.
	const meaning = page.getByRole('article').first();
	await meaning.locator('summary', { hasText: 'Add example' }).click();
	await meaning.getByPlaceholder('German sentence').fill('Die Bank ist frisch gestrichen.');
	await meaning.getByPlaceholder('English (optional)').fill('The bench has just been painted.');
	await meaning.getByRole('button', { name: 'Add example' }).click();
	const mine = meaning.getByRole('listitem').filter({ hasText: 'Die Bank ist frisch gestrichen.' });
	await expect(mine.locator('a[data-source="manual"]')).toHaveText('yours');

	// The card back shows the same markers.
	await page.goto('/study?type=new');
	await page.getByRole('button', { name: 'Flip' }).click();
	const back = page.getByRole('listitem').filter({ hasText: 'Die Bank ist frisch gestrichen.' });
	await expect(back.locator('a[data-source="manual"]')).toHaveText('yours');
	await expect(page.locator('a[data-source="tatoeba"]').first()).toBeVisible();

	await back.getByRole('link', { name: 'yours' }).click();
	await expect(page).toHaveURL(/\/about#yours$/);
	await expect(page.locator('section#yours')).toBeInViewport();
});
