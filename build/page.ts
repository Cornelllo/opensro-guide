import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { drawDiagram, type Diagram } from './diagrams.ts';
import { GUIDE_FILE, SCENE_FILE, readSource } from './files.ts';
import { diagramSources, renderGuide } from './render.ts';

/**
 * What the page may load. It is in the page itself, so that it applies on every web host. The text comes from
 * another repository, and this is the second line of defence after render.ts.
 */
const CONTENT_SECURITY_POLICY =
	"default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'";

/** The tags that need the page's full address. */
function addressTags(siteUrl: string): string {
	const url = new URL(siteUrl).href;
	const picture = new URL('preview.jpg', url.endsWith('/') ? url : `${url}/`).href;
	return [
		`<link rel="canonical" href="${url}" />`,
		`<meta property="og:url" content="${url}" />`,
		`<meta property="og:image" content="${picture}" />`,
		'<meta property="og:image:width" content="1200" />',
		'<meta property="og:image:height" content="630" />',
		'<meta name="twitter:card" content="summary_large_image" />',
	].join('\n\t\t');
}

/** Puts the guide into index.html, in place of its `guide:` comments. */
export async function fillPage(page: string, siteUrl?: string): Promise<string> {
	const markdown = readFileSync(GUIDE_FILE, 'utf8');
	const diagrams = new Map<string, Diagram>();
	for (const source of diagramSources(markdown)) diagrams.set(source, await drawDiagram(source));
	const { html, sections } = renderGuide(markdown, diagrams);
	const { repository, commit, date } = readSource();
	const file = `https://github.com/${repository}/blob/${commit}/docs/architecture/ARCHITECTURE.md`;
	const parts: Record<string, string> = {
		address: siteUrl ? addressTags(siteUrl) : '',
		contents: sections.map(({ id, title }) => `<li><a href="#${id}">${title}</a></li>`).join(''),
		date,
		scene: readFileSync(SCENE_FILE, 'utf8'),
		text: html,
		source: `<a href="${file}">ARCHITECTURE.md</a>, version of <time datetime="${date}">${date}</time>`,
	};
	return page.replace(/<!-- guide:(\w+) -->/g, (comment, name: string) => parts[name] ?? comment);
}

export function guidePage(siteUrl?: string): Plugin {
	return {
		name: 'guide-page',
		transformIndexHtml: {
			order: 'pre',
			handler: async (page, { server }) => ({
				html: await fillPage(page, siteUrl),
				// Vite's development server needs inline styles, so the policy is only in the built page.
				tags: server
					? []
					: [
							{
								tag: 'meta',
								attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
								injectTo: 'head-prepend',
							},
						],
			}),
		},
	};
}
