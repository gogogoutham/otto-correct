import { defineConfig, devices } from '@playwright/test';
import { BASE_URL, DATABASE_URL, PORT, TIME_ZONE } from './e2e/support/env.js';

/**
 * End-to-end tests: `npm run test:e2e`. Builds the app, serves it with `vite preview`
 * against its own database (see e2e/support/env.ts) and runs every spec on a desktop
 * and a phone viewport.
 */
export default defineConfig({
	testDir: './e2e',
	globalSetup: './e2e/global-setup.ts',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	// Specs must pass without retries (issue #8); flakes should fail loudly.
	retries: 0,
	workers: process.env.CI ? 2 : undefined,
	reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL: BASE_URL,
		timezoneId: TIME_ZONE,
		locale: 'en-GB',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure'
	},
	projects: [
		{ name: 'setup', testMatch: /auth\.setup\.ts/ },
		{
			name: 'desktop',
			use: { ...devices['Desktop Chrome'] },
			dependencies: ['setup']
		},
		{
			name: 'mobile',
			use: { ...devices['Pixel 7'] },
			dependencies: ['setup']
		}
	],
	webServer: {
		command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
		url: `${BASE_URL}/login`,
		// Always start a fresh server: one already on the port may point at another database.
		reuseExistingServer: false,
		timeout: 180_000,
		stdout: 'ignore',
		stderr: 'pipe',
		env: {
			DATABASE_URL,
			// No first-account bootstrap and no AI: the global setup creates the account.
			ADMIN_USERNAME: '',
			ADMIN_PASSWORD: '',
			ANTHROPIC_API_KEY: '',
			// Never reach out to kaikki.org: searches and re-syncs use the stored entries.
			DICTIONARY_OFFLINE: '1'
		}
	}
});
