/** The header nav (#15): a menu on phones, a row of links on wider screens. */
import { expect, test } from './support/fixtures.js';
import { mainNav } from './support/nav.js';

const LINKS = ['Collection', 'Review', 'Groups', 'Reference', 'Settings'];

test('every page is one or two taps away, and the current one is marked', async ({
	page,
	user
}, info) => {
	void user;
	await page.goto('/');
	const nav = page.getByRole('navigation', { name: 'Main' });
	const menu = nav.getByRole('button', { name: 'Menu' });
	await expect(nav.getByRole('searchbox', { name: 'Search' })).toBeVisible();

	if (info.project.name === 'mobile') {
		// Search and the menu button only, until the menu opens.
		await expect(nav.getByRole('link', { name: 'Collection' })).toBeHidden();
		await expect(menu).toHaveAttribute('aria-expanded', 'false');
		const box = await menu.boundingBox();
		expect(box!.width).toBeGreaterThanOrEqual(44);
		expect(box!.height).toBeGreaterThanOrEqual(44);

		await menu.click();
		await expect(menu).toHaveAttribute('aria-expanded', 'true');
		// Escape closes it.
		await page.keyboard.press('Escape');
		await expect(nav.getByRole('link', { name: 'Collection' })).toBeHidden();
	} else {
		await expect(menu).toBeHidden();
	}

	for (const name of LINKS) {
		const link = (await mainNav(page)).getByRole('link', { name, exact: true });
		await expect(link).toBeVisible();
		await link.click();
		await expect(page.getByRole('heading', { level: 1 })).toContainText(name);
		await expect(nav.getByRole('link', { name, exact: true, includeHidden: true })).toHaveAttribute(
			'aria-current',
			'page'
		);
		// The menu closes once the page changes.
		if (info.project.name === 'mobile') {
			await expect(menu).toHaveAttribute('aria-expanded', 'false');
			await expect(nav.getByRole('link', { name, exact: true })).toBeHidden();
		}
	}

	await (await mainNav(page)).getByRole('button', { name: 'Log out' }).click();
	await expect(page).toHaveURL(/\/login/);
});

test('study controls stay in view on a long card back', async ({ page, seed }) => {
	await seed.add({ headword: 'fahren', pos: 'verb' }, { senses: 'all' });
	await page.setViewportSize({ width: 375, height: 667 });
	await page.goto('/study?type=new&dir=de_en');
	const flip = page.getByRole('button', { name: 'Flip' });
	const before = await flip.boundingBox();
	expect(before!.height).toBeGreaterThanOrEqual(44);
	await flip.click();
	const next = page.getByRole('button', { name: 'Reviewed · next' });
	await expect(next).toBeInViewport();
	// The back is taller than the screen, and the button stays put while it scrolls.
	expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(667);
	await page.mouse.wheel(0, 400);
	await expect(next).toBeInViewport();
	const after = await next.boundingBox();
	expect(after!.height).toBe(before!.height);
});

test('the umlaut bar never covers the field it types into', async ({ page, user }) => {
	void user;
	await page.setViewportSize({ width: 375, height: 500 });
	await page.goto('/words/new');
	// The last German field on the page, near its end.
	const field = page.locator('input[data-german], textarea[data-german]').last();
	await field.focus();
	const bar = page.getByRole('toolbar', { name: 'German characters' });
	await expect(bar).toBeVisible();
	await expect
		.poll(async () => (await field.boundingBox())!.y + (await field.boundingBox())!.height)
		.toBeLessThanOrEqual((await bar.boundingBox())!.y);
	await bar.getByRole('button', { name: 'ü' }).click();
	await expect(field).toHaveValue(/ü$/);
});
