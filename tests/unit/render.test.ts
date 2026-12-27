import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GUIDE_FILE } from '../../build/files';
import { diagramSources, isGuide, linkedPaths, renderGuide } from '../../build/render';

const DIAGRAM = { width: 10, height: 20, pictures: { light: 'data:light', dark: 'data:dark' } };
const saved = readFileSync(GUIDE_FILE, 'utf8');

/** A guide with every section it needs, and the given text in the first. */
function guide(text: string): string {
	return `# Architecture\n\nIntro\n\n## The idea in one minute\n\n${text}\n\n## The tech stack\n\n## Where to find things\n\n## Glossary\n`;
}

const render = (text: string): string => renderGuide(guide(text), new Map()).html;

it('renders the saved guide, with an entry in the contents for each section', () => {
	const diagrams = new Map(diagramSources(saved).map((source) => [source, DIAGRAM]));
	const { html, sections } = renderGuide(saved, diagrams);
	expect(sections.map(({ title }) => title)).toEqual(expect.arrayContaining(['The tech stack', 'Server', 'Glossary']));
	for (const [, id = ''] of html.matchAll(/href="#([^"]+)"/g)) expect(html).toContain(`id="${id}"`);
	expect(html).not.toMatch(/ style=/);
});

it('refuses a text without the main sections', () => {
	const renamed = guide('').replace('## Glossary', '## Words');
	expect(isGuide(renamed)).toBe(false);
	expect(() => renderGuide(renamed, new Map())).toThrow('renamed');
});

it('does not let the text add markup, scripts, styles or outside pictures', () => {
	expect(render('<script>alert(1)</script>')).toContain('&lt;script&gt;');
	expect(render('a <img src=x onerror=alert(1)>')).not.toContain('<img');
	expect(render('[click](javascript:alert(1))')).not.toContain('href="javascript');
	expect(render('![tracker](https://example.org/x.png)')).not.toContain('<img');
	expect(render('| a |\n| :-: |\n| b |')).not.toContain('style');
	expect(render('[x](https://example.org/?a="onclick="b)')).not.toContain('"onclick');
});

it('escapes headings, in the text and in the contents', () => {
	const { html, sections } = renderGuide(guide('## A <img src=x> "heading"'), new Map());
	expect(html).not.toContain('<img');
	expect(sections.map(({ title }) => title)).toContain('A &lt;img src=x&gt; &quot;heading&quot;');
});

it('gives headings with the same words different ids, as GitHub does', () => {
	const html = render('### Production\n\n### Production');
	expect(html).toContain('id="production"');
	expect(html).toContain('id="production-1"');
});

it('links code paths and relative links to the repository', () => {
	const html = render(
		'`apps/server/internal/`, `apps/server/.generated/data`, `pnpm local`, [`docs/a.md`](ASSETS.md), [guide](../guides/X.md#top)',
	);
	expect(linkedPaths(html)).toEqual(['apps/server/internal', 'docs/architecture/ASSETS.md', 'docs/guides/X.md']);
	expect(html).toContain('<code>pnpm local</code>');
});

it('fails when a diagram was not drawn', () => {
	expect(() => render('```mermaid\nflowchart LR\n```')).toThrow('was not drawn');
});
