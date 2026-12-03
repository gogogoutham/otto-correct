/** Flow 5: cram by tag, with and without known cards. */
import { expect, test } from './support/fixtures.js';
import { left } from './support/study.js';

test('cram follows the tag filter and leaves known cards out unless asked', async ({
	page,
	seed
}) => {
	await seed.add({ headword: 'fahren', pos: 'verb' }, { senses: [0, 1], tags: ['travel'] });
	await seed.add({ headword: 'ankommen', pos: 'verb' }, { tags: ['travel'], status: 'known' });
	await seed.add({ headword: 'See', pos: 'noun', gender: 'm' }, { tags: ['nature'] });

	await page.goto('/review');
	const cram = page.getByRole('link', { name: /^Cram Every card/ });
	const cramKnown = page.getByRole('link', { name: /^Cram with known cards/ });

	// No filter: every studying card; known ones only in the second choice.
	await expect(cram).toContainText(/3$/);
	await expect(cramKnown).toContainText(/4$/);

	await page.getByRole('checkbox', { name: 'travel' }).check();
	await page.getByRole('button', { name: 'Update counts' }).click();
	await expect(page).toHaveURL(/tag=travel/);
	await expect(cram).toContainText(/2$/);
	await expect(cramKnown).toContainText(/3$/);

	// "Include known" is off by default...
	await cram.click();
	await expect(page.getByRole('heading', { name: 'Cram', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: /travel/ })).toBeVisible();
	await expect(left(page)).toHaveText('2 left');

	// ...and on when chosen.
	await page.goBack();
	await cramKnown.click();
	await expect(page.getByRole('heading', { name: 'Cram (with known)' })).toBeVisible();
	await expect(left(page)).toHaveText('3 left');
});
