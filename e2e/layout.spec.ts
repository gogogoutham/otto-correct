/**
 * Mobile polish (#15): no route scrolls sideways, on a phone (375px) and a tablet (768px)
 * on the mobile project and at the desktop project's own width.
 */
import type { Page, TestInfo } from '@playwright/test';
import { expect, test } from './support/fixtures.js';

/** How far the page scrolls sideways (0 when it doesn't), and what sticks out. */
const overflow = (page: Page) =>
	page.evaluate(() => {
		const width = document.documentElement.clientWidth;
		const extra = document.documentElement.scrollWidth - width;
		const culprits = extra
			? [...document.querySelectorAll('body *')]
					.filter((el) => el.getBoundingClientRect().right > width + 1)
					.slice(0, 5)
					.map((el) => `${el.tagName.toLowerCase()}.${el.className}`.slice(0, 120))
			: [];
		return { extra, culprits };
	});

const widths = (info: TestInfo) => (info.project.name === 'mobile' ? [375, 768] : [null]);

async function expectNoSidewaysScroll(page: Page, info: TestInfo, path: string, flip = false) {
	for (const width of widths(info)) {
		if (width) await page.setViewportSize({ width, height: 800 });
		await page.goto(path);
		if (flip) await page.getByRole('button', { name: 'Flip' }).click();
		expect(await overflow(page), `${path} at ${width ?? 'desktop'}px`).toEqual({
			extra: 0,
			culprits: []
		});
	}
}

test('no route scrolls sideways', async ({ page, seed }, info) => {
	test.slow();
	await seed.add({ headword: 'fahren', pos: 'verb' }, { senses: 'all', tags: ['travel'] });
	await seed.add({ headword: 'Bank', pos: 'noun', plural: 'Bänke' }, { senses: 'all' });
	await seed.add({ headword: 'ankommen', pos: 'verb' });
	await seed.add({ headword: 'doch', pos: 'particle' }, { status: 'known' });
	const [card] = await seed.cards();

	await page.goto('/groups');
	await page.getByRole('button', { name: 'Load starter groups' }).click();
	await expect(page.getByRole('status')).toContainText(/Added \d+ groups/);
	const groupHref = await page.getByRole('link', { name: /^to \(a place\)/ }).getAttribute('href');

	await page.goto('/collection');
	const wordHref = await page
		.getByRole('link', { name: /fahren/ })
		.first()
		.getAttribute('href');

	const routes = [
		'/',
		'/collection',
		'/collection?flagged=1',
		'/review',
		'/groups',
		groupHref!,
		'/prefixes',
		'/prefixes/ent',
		'/search?q=fahren',
		'/search?q=Bank',
		'/search?q=Donaudampfschifffahrtsgesellschaft',
		'/words/new?headword=Donaudampfschifffahrtsgesellschaftskapitän',
		wordHref!,
		`/cards/${card.id}`,
		'/settings',
		'/reference',
		'/reference/pronouns',
		'/reference/articles',
		'/reference/adjective-endings',
		'/reference/numbers',
		'/about'
	];
	for (const path of routes) await expectNoSidewaysScroll(page, info, path);

	// Card backs, in both directions, and a group card.
	await expectNoSidewaysScroll(page, info, '/study?type=new', true);
	await expectNoSidewaysScroll(page, info, '/study?type=new&dir=de_en', true);
	await expectNoSidewaysScroll(page, info, `/cards/${card.id}?dir=de_en`);
});

test('logged-out pages do not scroll sideways', async ({ browser }, info) => {
	const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
	const page = await context.newPage();
	for (const path of ['/login', '/about']) await expectNoSidewaysScroll(page, info, path);
	await context.close();
});
