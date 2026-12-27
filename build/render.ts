import MarkdownIt from 'markdown-it';
import type { ThemeName } from './palette.ts';
import type { Diagram } from './diagrams.ts';

const REPOSITORY = 'https://github.com/opensro-dev/opensro';
/** Relative links in the guide start from its folder in the OpenSRO repository. */
const GUIDE_FOLDER = `${REPOSITORY}/blob/main/docs/architecture/`;
/** Code spans that name a tracked file or folder. Generated ones are not in the repository. */
const REPOSITORY_PATH = /^(?:apps|docs|scripts|tools|\.github)\/(?!.*\.generated)[\w./-]*$/;
/** Without these, the text is not the guide this page was made for. */
const REQUIRED_SECTIONS = ['The idea in one minute', 'The tech stack', 'Where to find things', 'Glossary'];

/** A main section, ready to put into HTML. */
export interface Section {
	id: string;
	title: string;
}

export interface Guide {
	html: string;
	sections: Section[];
}

export function isGuide(markdown: string): boolean {
	return REQUIRED_SECTIONS.every((title) => markdown.includes(`\n## ${title}\n`));
}

/** The source of every Mermaid diagram in the guide. */
export function diagramSources(markdown: string): string[] {
	const blocks = new MarkdownIt().parse(markdown, {}).filter(({ type, info }) => type === 'fence' && info.trim() === 'mermaid');
	return blocks.map(({ content }) => content);
}

/** The id GitHub gives a heading, so that links within the guide work here too. It is safe to put into HTML. */
function headingId(title: string): string {
	return title
		.toLowerCase()
		.replace(/[^\p{L}\p{N}\s_-]/gu, '')
		.replace(/\s/g, '-');
}

/**
 * Turns the guide into HTML, without its title and list of contents, which the page has its own versions of.
 *
 * The text comes from another repository. Raw HTML in it is shown as text, and nothing it contains becomes a
 * script, an inline style or a picture from elsewhere.
 *
 * @param diagrams A drawing of every source that diagramSources() returns.
 */
export function renderGuide(markdown: string, diagrams: Map<string, Diagram>): Guide {
	if (!isGuide(markdown)) throw new Error('This is not the OpenSRO architecture guide, or its main sections were renamed');
	const sections: Section[] = [];
	const parser = new MarkdownIt({ html: false });
	const { rules } = parser.renderer;
	const { escapeHtml } = parser.utils;
	const headings = new Map<string, number>();
	let heading = '';

	rules.heading_open = (tokens, index) => {
		const { tag } = tokens[index] ?? {};
		const inline = tokens[index + 1];
		heading = (inline?.children ?? []).map(({ content }) => content).join('');
		const plainId = headingId(heading);
		const earlier = headings.get(plainId) ?? 0;
		headings.set(plainId, earlier + 1);
		const id = earlier === 0 ? plainId : `${plainId}-${earlier}`;
		if (tag === 'h2') sections.push({ id, title: escapeHtml(heading.replace(/ \(.*\)$/, '')) });
		return `<${tag ?? 'h2'} id="${id}">`;
	};
	rules.fence = (tokens, index) => {
		const { content = '', info = '' } = tokens[index] ?? {};
		if (info.trim() !== 'mermaid') return `<pre><code>${escapeHtml(content)}</code></pre>`;
		const diagram = diagrams.get(content);
		if (!diagram) throw new Error(`The diagram under "${heading}" was not drawn`);
		const { width, height, pictures } = diagram;
		const picture = (theme: ThemeName): string =>
			`<img class="${theme}" src="${pictures[theme]}" width="${width}" height="${height}" alt="Diagram: ${escapeHtml(heading)}" />`;
		return `<div class="diagram" tabindex="0" role="group" aria-label="Diagram">${picture('light')}${picture('dark')}</div>`;
	};
	rules.code_inline = (tokens, index) => {
		const { content = '' } = tokens[index] ?? {};
		const code = `<code>${escapeHtml(content)}</code>`;
		const insideLink = tokens.slice(0, index).findLast(({ type }) => type.startsWith('link_'))?.type === 'link_open';
		if (insideLink || !REPOSITORY_PATH.test(content)) return code;
		return `<a href="${REPOSITORY}/tree/main/${content.replace(/\/$/, '')}">${code}</a>`;
	};
	rules.link_open = (tokens, index) => {
		const href = String(tokens[index]?.attrGet('href') ?? '');
		return `<a href="${escapeHtml(href.startsWith('#') ? href : new URL(href, GUIDE_FOLDER).href)}">`;
	};
	rules.image = (tokens, index) => escapeHtml(tokens[index]?.content ?? '');
	rules.table_open = () => '<div class="table"><table>';
	rules.table_close = () => '</table></div>';
	// The parser aligns columns with inline styles, which the Content Security Policy forbids.
	rules.th_open = () => '<th>';
	rules.td_open = () => '<td>';

	const html = parser.render(markdown.slice(markdown.indexOf('\n## ')));
	return { html, sections };
}

/** The repository paths that a page links to. */
export function linkedPaths(html: string): string[] {
	const links = html.matchAll(/href="https:\/\/github\.com\/opensro-dev\/opensro\/(?:blob|tree)\/main\/([^"#]+)/g);
	return [...new Set([...links].map(([, path = '']) => decodeURIComponent(path).replace(/\/$/, '')))].sort();
}
