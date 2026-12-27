import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { fillPage } from '../../build/page';

const page = readFileSync('index.html', 'utf8');

it('fills in every part of the page', async () => {
	const html = await fillPage(page);
	expect(html).not.toContain('<!-- guide:');
	expect(html).toMatch(/"dateModified": "\d{4}-\d{2}-\d{2}"/);
	expect(html).not.toContain('rel="canonical"');
});

it.each(['https://example.org/guide', 'https://example.org/guide/'])('names its own address when it knows it: %s', async (url) => {
	const html = await fillPage(page, url);
	expect(html).toContain(`<link rel="canonical" href="${url}" />`);
	expect(html).toContain('content="https://example.org/guide/preview.jpg"');
});
