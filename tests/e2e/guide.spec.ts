import { expect, test as base, type Page } from '@playwright/test';

/** Fails the test on uncaught errors, blocked content, missing files and requests to other sites. */
const test = base.extend<{ page: Page }>({
	page: async ({ page, baseURL }, use) => {
		const problems: string[] = [];
		page.on('pageerror', (error) => problems.push(error.message));
		page.on('console', (message) => {
			if (message.type() === 'error') problems.push(message.text());
		});
		page.on('request', (request) => {
			if (!request.url().startsWith(baseURL ?? '') && !request.url().startsWith('data:')) problems.push(request.url());
		});
		await page.goto('./');
		await use(page);
		expect(problems).toEqual([]);
	},
});

test('steps through the journeys on the map', async ({ page }) => {
	await expect(page.getByRole('button', { name: 'Follow a click' })).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('button', { name: 'Back' })).toBeDisabled();

	await page.getByRole('button', { name: 'Follow a login' }).click();
	const steps = await page.locator('.journey:visible li').count();
	const first = (await page.locator('.journey li:visible strong').textContent()) ?? '';
	await page.getByRole('button', { name: 'Next step' }).click();
	await expect(page.locator('#count')).toHaveText(`Step 2 of ${steps}`);
	await expect(page.locator('#map-agent')).toHaveClass(/to/);
	await expect(page.locator('#arrow line')).toHaveAttribute('x1', /\d/);
	for (let step = 2; step < steps; step++) await page.getByRole('button', { name: 'Next step' }).click();
	await page.getByRole('button', { name: 'Start again' }).click();
	await expect(page.locator('.journey li:visible strong')).toHaveText(first);
});

test('shows the text, and the diagrams in the chosen theme', async ({ page }) => {
	await page.locator('.contents').getByRole('link', { name: 'Glossary' }).click();
	await expect(page.getByRole('heading', { name: 'Glossary' })).toBeInViewport();
	const pictures = page.locator('.diagram img:visible');
	const sizes = await pictures.evaluateAll((images: HTMLImageElement[]) => images.map((image) => image.naturalWidth));
	expect(sizes.length).toBeGreaterThan(0);
	for (const size of sizes) expect(size).toBeGreaterThan(300);
	const light = await pictures.first().getAttribute('src');

	await page.getByRole('button', { name: 'Dark mode' }).click();
	await expect(pictures).toHaveCount(sizes.length);
	expect(await pictures.first().getAttribute('src')).not.toBe(light);
	await page.reload();
	await expect(page.getByRole('button', { name: 'Light mode' })).toBeVisible();
	await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(13, 23, 50)');
});

test('has one main heading and a description that search engines show in full', async ({ page }) => {
	await expect(page.locator('h1')).toHaveCount(1);
	const description = (await page.locator('meta[name=description]').getAttribute('content')) ?? '';
	expect(description.length).toBeLessThanOrEqual(160);
	const structuredData = (await page.locator('script[type="application/ld+json"]').textContent()) ?? '';
	expect(JSON.parse(structuredData)).toMatchObject({ '@type': 'TechArticle', description });
});

for (const width of [360, 768, 861, 1200]) {
	test(`fits a screen of ${width} pixels`, async ({ page }) => {
		await page.setViewportSize({ width, height: 740 });
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
		await expect(page.getByRole('link', { name: 'Source code' })).toBeVisible();
	});
}

base('keeps the map still while its script loads', async ({ page }) => {
	const boxes = () =>
		page
			.locator('.tabs button, .node, .step, .guide')
			.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON() as DOMRect));
	await page.goto('./');
	// The first step stays in one box, so the script hides the arrow.
	await expect(page.locator('#arrow line')).toHaveClass('hidden');
	await page.evaluate(() => document.fonts.ready);
	const loaded = await boxes();
	await page.route('**/assets/*.js', (route) => route.abort());
	await page.reload();
	await page.evaluate(() => document.fonts.ready);
	await expect(page.locator('#arrow line')).not.toHaveClass('hidden');
	expect(await boxes()).toEqual(loaded);
});

base('works when the browser blocks storage', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(window, 'localStorage', {
			get: () => {
				throw new DOMException('Access is denied', 'SecurityError');
			},
		});
	});
	await page.goto('./');
	await page.getByRole('button', { name: 'Dark mode' }).click();
	await expect(page.getByRole('button', { name: 'Light mode' })).toBeVisible();
});
