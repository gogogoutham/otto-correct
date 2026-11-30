/** Steps inside a study session. */
import { expect, type Page } from '@playwright/test';

/** The "N left" line of the current session. */
export const left = (page: Page) => page.getByText(/^\d+ left$/);

/** Flips the current card, marks it reviewed and waits for the next one. Returns its card id. */
export async function reviewCurrent(page: Page): Promise<number> {
	const before = await left(page).textContent();
	await page.getByRole('button', { name: 'Flip' }).click();
	const next = page.getByRole('button', { name: 'Reviewed · next' });
	await expect(next).toBeVisible();
	const cardId = Number(
		await page.locator('form', { has: next }).locator('input[name="cardId"]').inputValue()
	);
	await next.click();
	const remaining = Number(before!.split(' ')[0]) - 1;
	if (remaining) await expect(left(page)).toHaveText(`${remaining} left`);
	else await expect(page.getByText('Nothing left here for now.')).toBeVisible();
	return cardId;
}

export const nothingLeft = (page: Page) => page.getByText('Nothing left here for now.');
