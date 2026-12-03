/**
 * Settings shared by the Playwright config, the global setup and the fixtures.
 *
 * E2E tests get their own database (by default the DATABASE_URL database name plus
 * `_e2e`), which the global setup wipes and re-creates on every run.
 */
const DEFAULT_URL = 'postgres://postgres:postgres@localhost:5432/otto';

function e2eDatabaseUrl(): string {
	if (process.env.E2E_DATABASE_URL) return process.env.E2E_DATABASE_URL;
	const url = new URL(process.env.DATABASE_URL || DEFAULT_URL);
	url.pathname = `${url.pathname.replace(/^\//, '') || 'otto'}_e2e`;
	return url.toString();
}

export const DATABASE_URL = e2eDatabaseUrl();
export const PORT = Number(process.env.E2E_PORT || 4173);
export const BASE_URL = `http://localhost:${PORT}`;

/** The account the global setup creates and the auth setup logs in with. */
export const TEST_USER = { username: 'e2e', password: 'e2e-password' };
export const STORAGE_STATE = 'e2e/.auth/user.json';

/**
 * A fixed UTC offset where it is around midday right now, so no spec ever straddles the
 * user's midnight: "today" (new cards, reviewed-today) can't change mid-run. Computed once
 * in the main process and passed to workers through the environment.
 */
export function middayTimeZone(now = new Date()): string {
	const hour = now.getUTCHours() + now.getUTCMinutes() / 60;
	let best = 0;
	for (let offset = -12; offset <= 14; offset++) {
		const local = (((hour + offset) % 24) + 24) % 24;
		const bestLocal = (((hour + best) % 24) + 24) % 24;
		if (Math.abs(local - 12) < Math.abs(bestLocal - 12)) best = offset;
	}
	// Etc/GMT zones use POSIX signs: UTC+3 is Etc/GMT-3.
	return best === 0 ? 'Etc/UTC' : `Etc/GMT${best > 0 ? '-' : '+'}${Math.abs(best)}`;
}

process.env.E2E_TIME_ZONE ??= middayTimeZone();
export const TIME_ZONE = process.env.E2E_TIME_ZONE;
