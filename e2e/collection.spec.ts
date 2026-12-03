/** The collection list (#9) and bulk actions on it (#10). */
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures.js';
import { mainNav } from './support/nav.js';

/** Each row's checkbox is labelled "Select <headword>: <first gloss>". */
const rows = (page: Page) => page.getByRole('checkbox', { name: /^Select [^:]+: / });
const headwords = async (page: Page) =>
	(await rows(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')!))).map(
		(label) => label.replace(/^Select /, '').split(':')[0]
	);
const summary = (page: Page) =>
	page.getByRole('paragraph').filter({ hasText: /^\s*\d+\s+meanings?[.;]/ });

test('filters by status, tag, flag and part of speech, and sorts by last reviewed', async ({
	page,
	seed
}) => {
	const [ride, drive] = await seed.add(
		{ headword: 'fahren', pos: 'verb' },
		{ senses: [0, 1], tags: ['travel'] }
	);
	const [doch] = await seed.add(
		{ headword: 'doch', pos: 'particle' },
		{ tags: ['grammar'], status: 'known' }
	);
	await seed.add({ headword: 'See', pos: 'noun', gender: 'm' }, { status: 'not_in_deck' });
	await seed.flag(drive);
	const cards = await seed.cards();
	const cardOf = (meaningId: number) => cards.find((c) => c.meaningId === meaningId)!.id;
	await seed.review(cardOf(ride), 5);
	await seed.review(cardOf(doch), 1);

	// Home's counts link to the list, pre-filtered.
	await page.goto('/');
	await page.getByRole('link', { name: '2 studying' }).click();
	await expect(page).toHaveURL(/\/collection\?status=studying$/);
	await expect(summary(page)).toHaveText('2 meanings.');

	// Default: studying and known, not the meaning that isn't in the deck.
	await (await mainNav(page)).getByRole('link', { name: 'Collection' }).click();
	await expect(summary(page)).toHaveText('3 meanings.');
	expect((await headwords(page)).sort()).toEqual(['doch', 'fahren', 'fahren']);

	await page.getByRole('checkbox', { name: 'Studying' }).uncheck();
	await page.getByRole('checkbox', { name: 'Known' }).uncheck();
	await page.getByRole('checkbox', { name: 'Not in deck' }).check();
	await page.getByRole('button', { name: 'Show' }).click();
	await expect(summary(page)).toHaveText('1 meaning.');
	expect(await headwords(page)).toEqual(['See']);

	// A tag on a row filters by it.
	await page.getByRole('link', { name: 'Clear filters' }).click();
	await expect(summary(page)).toHaveText('3 meanings.');
	await page.getByRole('link', { name: 'travel', exact: true }).first().click();
	await expect(page).toHaveURL(/tag=travel/);
	await expect(summary(page)).toHaveText('2 meanings.');

	await page.goto('/collection?flagged=1');
	await expect(summary(page)).toHaveText('1 meaning.');
	await expect(page.getByRole('listitem').getByText('Flagged', { exact: true })).toBeVisible();

	await page.goto('/collection');
	await page.getByRole('combobox', { name: 'Part of speech' }).selectOption('particle');
	await page.getByRole('button', { name: 'Show' }).click();
	expect(await headwords(page)).toEqual(['doch']);

	// Last reviewed, both directions; the never-reviewed meaning comes last either way.
	await page.goto('/collection?sort=reviewed&dir=desc');
	await expect(summary(page)).toContainText('never-reviewed meanings come last');
	await expect(rows(page)).toHaveCount(3);
	expect(await headwords(page)).toEqual(['doch', 'fahren', 'fahren']);
	await expect(rows(page).last()).toHaveAccessibleName(/^Select fahren: /);
	await page.getByRole('combobox', { name: 'Sort direction' }).selectOption('asc');
	await page.getByRole('button', { name: 'Show' }).click();
	await expect(page).toHaveURL(/dir=asc/);
	expect(await headwords(page)).toEqual(['fahren', 'doch', 'fahren']);
	await expect(page.getByText('Never reviewed')).toHaveCount(1);
});

test('pages through 50 at a time', async ({ page, seed }) => {
	await seed.add({ headword: 'kommen', pos: 'verb' }, { senses: 'all' });
	await seed.add({ headword: 'für', pos: 'preposition' }, { senses: 'all' });
	await seed.add({ headword: 'zu', pos: 'preposition' }, { senses: 'all' });
	await seed.add({ headword: 'auf', pos: 'preposition' }, { senses: 'all' });

	await page.goto('/collection');
	const total = Number((await summary(page).textContent())!.trim().split(/\s/)[0]);
	expect(total).toBeGreaterThan(50);
	await expect(rows(page)).toHaveCount(50);
	const pages = page.getByRole('navigation', { name: 'Pages' });
	await expect(pages).toContainText('Page 1 of 2');
	await expect(pages.getByRole('link', { name: '← Previous' })).toHaveCount(0);

	await pages.getByRole('link', { name: 'Next →' }).click();
	await expect(page).toHaveURL(/page=2/);
	await expect(pages).toContainText('Page 2 of 2');
	await expect(rows(page)).toHaveCount(total - 50);
	await pages.getByRole('link', { name: '← Previous' }).click();
	await expect(rows(page)).toHaveCount(50);
});

test('bulk actions: tag a selection, then mark every matching meaning known', async ({
	page,
	seed
}) => {
	await seed.add({ headword: 'kommen', pos: 'verb' }, { senses: 'all' });
	await seed.add({ headword: 'für', pos: 'preposition' }, { senses: 'all' });
	await seed.add({ headword: 'zu', pos: 'preposition' }, { senses: 'all' });
	await seed.add({ headword: 'auf', pos: 'preposition' }, { senses: 'all' });
	await page.goto('/collection');
	const total = Number((await summary(page).textContent())!.trim().split(/\s/)[0]);

	// Two rows, add a tag.
	await rows(page).nth(0).check();
	await rows(page).nth(1).check();
	await expect(page.getByText('2 selected')).toBeVisible();
	await page.getByRole('combobox', { name: 'Bulk action' }).selectOption('add_tags');
	await page.getByRole('combobox', { name: 'Tags' }).fill('bulk-e2e');
	await page.getByRole('button', { name: 'Apply' }).click();
	await expect(page.getByRole('status')).toContainText('2 meanings');
	await expect(page.getByRole('link', { name: 'bulk-e2e', exact: true })).toHaveCount(2);
	await expect(rows(page).nth(0)).not.toBeChecked();

	await page.getByRole('link', { name: 'bulk-e2e', exact: true }).first().click();
	await expect(summary(page)).toHaveText('2 meanings.');

	// Every matching meaning, across both pages.
	await page.goto('/collection');
	await page.getByRole('checkbox', { name: 'Select all on this page' }).check();
	await expect(page.getByText('50 selected')).toBeVisible();
	await page.getByRole('button', { name: `Select all ${total} matching` }).click();
	await expect(page.getByText(`All ${total} selected.`)).toBeVisible();
	await expect(page.getByText(`${total} selected`, { exact: true })).toBeVisible();
	await page.getByRole('combobox', { name: 'Bulk action' }).selectOption('known');
	await page.getByRole('button', { name: 'Apply' }).click();
	await expect(page.getByRole('status')).toContainText(`${total} meanings marked known`);

	await page.goto('/');
	await expect(page.getByText(`0 studying · ${total} known`)).toBeVisible();

	// Remove one from the deck: it leaves the default view.
	await page.goto('/collection');
	await rows(page).first().check();
	await page.getByRole('combobox', { name: 'Bulk action' }).selectOption('not_in_deck');
	await page.getByRole('button', { name: 'Apply' }).click();
	await expect(summary(page)).toHaveText(`${total - 1} meanings.`);
});
