/** Flow 3: today's new cards. */
import { expect, test } from './support/fixtures.js';
import { left, nothingLeft, reviewCurrent } from './support/study.js';

test('Home offers the daily limit; reviewed cards leave and never come back the same day', async ({
	page,
	seed
}) => {
	// Seven cards with a daily limit of six.
	await seed.add({ headword: 'fahren', pos: 'verb' }, { senses: [0, 1, 2, 3, 4, 5] });
	await seed.add({ headword: 'doch', pos: 'particle' });

	await page.goto('/');
	const newCards = page.getByRole('link', { name: /New cards/ });
	await expect(newCards.getByRole('heading')).toHaveText(/New cards\s*6/);
	await expect(newCards).toContainText('up to 6 a day');

	await newCards.click();
	await expect(page.getByRole('heading', { name: 'New cards' })).toBeVisible();
	await expect(left(page)).toHaveText('6 left');

	// The card starts face down: the back (and the review button) shows only after a flip.
	await expect(page.getByRole('button', { name: 'Reviewed · next' })).toHaveCount(0);
	const seen = [await reviewCurrent(page), await reviewCurrent(page)];

	// Pause: Home's count has dropped.
	await page.getByRole('link', { name: 'Pause' }).click();
	await expect(newCards.getByRole('heading')).toHaveText(/New cards\s*4/);
	await expect(page.getByText('2 reviewed today')).toBeVisible();

	// A second session the same day picks up where the first stopped, with no repeats.
	await newCards.click();
	await expect(left(page)).toHaveText('4 left');
	for (let i = 0; i < 4; i++) seen.push(await reviewCurrent(page));
	expect(new Set(seen).size).toBe(6);
	await expect(nothingLeft(page)).toBeVisible();
	await expect(page.getByText("Today's new cards are done.")).toBeVisible();

	// The seventh card waits for tomorrow.
	await page.goto('/study?type=new');
	await expect(nothingLeft(page)).toBeVisible();
	await page.goto('/');
	await expect(newCards.getByRole('heading')).toHaveText(/New cards\s*0/);
	await expect(newCards).toContainText('Done for today');
});
