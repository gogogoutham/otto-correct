/** The header nav: a row of links on wide screens, a menu button on phones. */
import type { Page } from '@playwright/test';

/** The main nav, with its links showing (opens the menu on a phone). */
export async function mainNav(page: Page) {
	const nav = page.getByRole('navigation', { name: 'Main' });
	const menu = nav.getByRole('button', { name: 'Menu' });
	if ((await menu.isVisible()) && (await menu.getAttribute('aria-expanded')) !== 'true')
		await menu.click();
	return nav;
}
