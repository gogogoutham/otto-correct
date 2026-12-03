/** Flow 7: starter groups and group cards. */
import { expect, test } from './support/fixtures.js';
import { left, reviewCurrent } from './support/study.js';

test('starter members start greyed out; two in the deck make a group card (English → German only)', async ({
	page,
	user
}) => {
	void user;
	await page.goto('/groups');
	await page.getByRole('button', { name: 'Load starter groups' }).click();
	await expect(page.getByRole('status')).toContainText(/Added \d+ groups with \d+ members/);
	await expect(page.getByRole('button', { name: 'Load missing starter groups' })).toBeVisible();

	const toAPlace = page.getByRole('link', { name: /^to \(a place\)/ });
	await expect(toAPlace).toContainText('0/5 in deck');
	await toAPlace.click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('to (a place)');

	const member = (headword: string) =>
		page
			.getByRole('row')
			.filter({ has: page.getByRole('link', { name: new RegExp(`^${headword}\\b`) }) });
	// Every member is greyed out and offers "add to deck".
	for (const word of ['nach', 'zu', 'in', 'an', 'auf']) {
		await expect(member(word)).toContainText('not yet encountered');
		await expect(member(word)).toHaveClass(/text-stone-500/);
	}

	await member('nach').getByRole('button', { name: 'add to deck' }).click();
	await expect(member('nach')).not.toContainText('not yet encountered');
	await member('zu').getByRole('button', { name: 'add to deck' }).click();
	await expect(member('zu')).not.toContainText('not yet encountered');
	await expect(member('in')).toContainText('not yet encountered');

	await page.goto('/groups');
	await expect(toAPlace).toContainText(/2\/5 in deck\s*·\s*card/);

	// English → German: the two meaning cards plus the group card.
	await page.goto('/study?type=new');
	await expect(left(page)).toHaveText('3 left');
	let sawGroup = false;
	for (let i = 0; i < 3; i++) {
		if (await page.getByText('contrast group', { exact: true }).isVisible()) {
			sawGroup = true;
			await expect(page.getByText('to (a place)', { exact: true })).toBeVisible();
		}
		await reviewCurrent(page);
	}
	expect(sawGroup).toBe(true);
});

test('group cards are left out of German → English sessions', async ({ page, user }) => {
	void user;
	await page.goto('/groups');
	await page.getByRole('button', { name: 'Load starter groups' }).click();
	await expect(page.getByRole('status')).toBeVisible();
	await page.getByRole('link', { name: /^to \(a place\)/ }).click();
	for (const word of ['nach', 'zu']) {
		const row = page
			.getByRole('row')
			.filter({ has: page.getByRole('link', { name: new RegExp(`^${word}\\b`) }) });
		await row.getByRole('button', { name: 'add to deck' }).click();
		await expect(row).not.toContainText('not yet encountered');
	}

	await page.goto('/study?type=new&dir=de_en');
	await expect(page.getByRole('button', { name: /German → English/ })).toBeVisible();
	await expect(left(page)).toHaveText('2 left');
	await page.goto('/study?type=new');
	await expect(left(page)).toHaveText('3 left');
});
