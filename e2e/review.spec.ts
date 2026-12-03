/** Flow 4: review windows by first-seen date. */
import { expect, test } from './support/fixtures.js';
import { left, nothingLeft, reviewCurrent } from './support/study.js';

test('anchors show their counts before starting; resuming skips cards reviewed today', async ({
	page,
	seed
}) => {
	await seed.add({ headword: 'fahren', pos: 'verb' }, { senses: [0, 1, 2, 3] });
	const [a, b, c, unseen] = await seed.cards();
	// a: first seen 2 days ago. b: 3 days ago. c: 20 days ago, revisited 10 days ago.
	await seed.review(a.id, 2);
	await seed.review(b.id, 3);
	await seed.review(c.id, 20);
	await seed.review(c.id, 10, 'review');
	void unseen; // Never reviewed: in no review window.

	await page.goto('/review');
	const choice = (label: string) => page.getByRole('link', { name: new RegExp(`^${label}\\b`) });
	await expect(choice('Last 7 days')).toContainText(/2$/);
	await expect(choice('Last 30 days')).toContainText(/3$/);
	await expect(choice('Never revisited')).toContainText(/2$/);

	// Home nudges with the never-revisited count.
	await page.goto('/');
	await expect(page.getByRole('main').getByRole('link', { name: /^Review/ })).toContainText(
		'2 cards seen once and never revisited'
	);

	// Start the 30-day window, review one card, pause.
	await page.goto('/review');
	await choice('Last 30 days').click();
	await expect(page.getByRole('heading', { name: 'Review: Last 30 days' })).toBeVisible();
	await expect(left(page)).toHaveText('3 left');
	const first = await reviewCurrent(page);
	await page.getByRole('link', { name: 'Pause' }).click();
	await expect(page).toHaveURL(/\/$/);

	// The window now leaves out the card reviewed today, and resuming skips it.
	await page.goto('/review');
	await expect(choice('Last 30 days')).toContainText(/2$/);
	await choice('Last 30 days').click();
	await expect(left(page)).toHaveText('2 left');
	const rest = [await reviewCurrent(page), await reviewCurrent(page)];
	expect(rest).not.toContain(first);
	expect(new Set([first, ...rest])).toEqual(new Set([a.id, b.id, c.id]));
	await expect(nothingLeft(page)).toBeVisible();
	await expect(
		page.getByText('Every card in this selection has been reviewed today.')
	).toBeVisible();
});
