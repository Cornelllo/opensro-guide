/**
 * Gets what the browser tests need, so that they run in a fresh copy of the repository: a build and a browser.
 *
 * It keeps a build that is already there, because that may be one made with SITE_URL, ready to publish.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PAGE_FILE = fileURLToPath(new URL('../dist/index.html', import.meta.url));

function run(command: string): void {
	// Through a shell, because npm and npx are scripts on Windows.
	const { status } = spawnSync(command, { shell: true, stdio: 'inherit' });
	if (status !== 0) process.exit(status ?? 1);
}

if (!existsSync(PAGE_FILE)) run('npm run build');
// Does nothing if the version that Playwright needs is already installed.
if (!process.env.CHROMIUM_PATH) run('npx playwright install --only-shell chromium');
