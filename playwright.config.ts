import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);
// In a folder rather than at the root, because the guide must work in either.
const folder = '/some/folder/';
const baseURL = `http://localhost:4175${folder}`;

export default defineConfig({
	testDir: 'tests/e2e',
	fullyParallel: true,
	forbidOnly: isCI,
	retries: isCI ? 1 : 0,
	reporter: isCI ? 'github' : 'list',
	use: { baseURL },
	projects: [
		{
			name: 'chromium',
			use: {
				...devices['Desktop Chrome'],
				// Set CHROMIUM_PATH to use an installed Chromium-based browser instead of Playwright's.
				launchOptions: { executablePath: process.env.CHROMIUM_PATH },
			},
		},
	],
	webServer: {
		// Its own port, so it may run beside a preview or development server of the same project.
		command: `npm run preview -- --base ${folder} --port 4175 --strictPort --bypass-lock`,
		url: baseURL,
		reuseExistingServer: !isCI,
	},
});
