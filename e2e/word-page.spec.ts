/** Flow 2: the word page. Manual edits survive a re-sync; homographs link to each other. */
import { eq, sql } from 'drizzle-orm';
import * as table from '../src/lib/server/db/schema.js';
import { expect, test } from './support/fixtures.js';

test('an edited field is marked and kept by a re-sync; other fields come back from the source', async ({
	page,
	seed,
	db
}) => {
	const [meaningId] = await seed.add({ headword: 'fahren', pos: 'verb' });
	const [{ wordId }] = await db
		.select({ wordId: table.meaning.wordId })
		.from(table.meaning)
		.where(eq(table.meaning.id, meaningId));

	await page.goto(`/words/${wordId}`);
	await page.getByText('Edit word').click();
	const preterite = page.getByRole('textbox', { name: /^Präteritum/ });
	await expect(preterite).toHaveValue('fuhr');
	await preterite.fill('fuhrte');
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(page.getByText('Saved.')).toBeVisible();
	await expect(page.getByRole('textbox', { name: /^Präteritum\s*edited$/ })).toHaveValue('fuhrte');
	await expect(page.getByRole('textbox', { name: 'Partizip II', exact: true })).toHaveValue(
		'gefahren'
	);

	// A field that was not edited by hand drifts from the source...
	await db
		.update(table.word)
		.set({ grammar: sql`${table.word.grammar} || '{"pastParticiple": "gefahrt"}'::jsonb` })
		.where(eq(table.word.id, wordId));
	await page.reload();
	await page.getByText('Edit word').click();
	await expect(page.getByRole('textbox', { name: 'Partizip II', exact: true })).toHaveValue(
		'gefahrt'
	);

	// ...and a re-sync puts it back, leaving the edited field alone. The E2E server is
	// offline, so the re-sync re-applies the stored dictionary entry.
	await page.getByRole('button', { name: 'Re-sync from Wiktionary' }).click();
	await expect(page.getByText('re-applied the stored entry')).toBeVisible();
	await expect(page.getByRole('textbox', { name: 'Partizip II', exact: true })).toHaveValue(
		'gefahren'
	);
	await expect(page.getByRole('textbox', { name: /^Präteritum\s*edited$/ })).toHaveValue('fuhrte');
});

test('homographs link to each other: der See and die See', async ({ page, seed }) => {
	await seed.add({ headword: 'See', pos: 'noun', gender: 'm' });
	await seed.add({ headword: 'See', pos: 'noun', gender: 'f' });

	await page.goto('/search?q=See');
	const collection = page.locator('section', {
		has: page.getByRole('heading', { name: 'In your collection' })
	});
	await collection.getByRole('link', { name: /^der\s*See/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText(/der\s*See/);

	await page.getByRole('link', { name: 'See (noun)' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText(/die\s*See/);

	await page.getByRole('link', { name: 'See (noun)' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText(/der\s*See/);
});
