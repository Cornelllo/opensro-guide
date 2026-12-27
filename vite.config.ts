import { defineConfig } from 'vitest/config';
import { guidePage } from './build/page.ts';

export default defineConfig({
	// Relative addresses, so that the site works in any folder of any web server.
	base: './',
	plugins: [guidePage(process.env.SITE_URL)],
	build: { target: 'es2022' },
	test: { include: ['tests/unit/**/*.test.ts'] },
});
