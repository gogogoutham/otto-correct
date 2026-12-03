/** Flow 6: actions inside a study session. */
import { expect, test } from './support/fixtures.js';
import { left } from './support/study.js';

test('flag and unflag the current card', async ({ page, seed }) => {
	await seed.add({ headword: 'fahren', pos: 'verb' });
	await page.goto('/study?type=new');
	await page.getByRole('button', { name: '⚐ Flag' }).click();
	await expect(page.getByRole('button', { name: '⚑ Unflag' })).toBeVisible();
	// Flagging keeps the same card and doesn't count as a review.
	await expect(left(page)).toHaveText('1 left');
	await page.reload();
	await page.getByRole('button', { name: '⚑ Unflag' }).click();
	await expect(page.getByRole('button', { name: '⚐ Flag' })).toBeVisible();
});

test('mark known: the card leaves the queue', async ({ page, seed }) => {
	await seed.add({ headword: 'fahren', pos: 'verb' }, { senses: [0, 1] });
	await page.goto('/study?type=new');
	await expect(left(page)).toHaveText('2 left');
	await page.getByRole('button', { name: 'Mark known' }).click();
	await expect(left(page)).toHaveText('1 left');

	await page.goto('/');
	await expect(page.getByText('1 studying · 1 known')).toBeVisible();
	await page.goto('/study?type=new');
	await expect(left(page)).toHaveText('1 left');
});

test('edit the Meaning from inside the session, then return to the card', async ({
	page,
	seed
}) => {
	await seed.add({ headword: 'fahren', pos: 'verb' }, { senses: [0, 1] });
	await page.goto('/study?type=new');
	await expect(left(page)).toHaveText('2 left');
	// The current card's meaning (the flag form carries it).
	const meaningId = await page.locator('input[name="meaningId"]').first().inputValue();

	await page.getByRole('link', { name: 'Edit word or meaning' }).click();
	await expect(page).toHaveURL(/\/words\/\d+\?return=/);
	const meaning = page.locator('article', {
		has: page.locator(`input[name="meaningId"][value="${meaningId}"]`)
	});
	await meaning.getByText('Edit meaning').click();
	await meaning.getByRole('textbox', { name: /^Translations/ }).fill('to travel by car (e2e)');
	await meaning.getByRole('button', { name: 'Save' }).click();
	await expect(meaning.getByText('to travel by car (e2e)', { exact: true })).toBeVisible();

	await page.getByRole('link', { name: '← Back to the card' }).click();
	await expect(page.getByRole('heading', { name: 'New cards' })).toBeVisible();
	await expect(left(page)).toHaveText('2 left');
	await expect(page.getByText('to travel by car (e2e)', { exact: true })).toBeVisible();
});
