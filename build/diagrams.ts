import mermaid from 'mermaid';
import { PALETTES, type ThemeName } from './palette.ts';

export interface Diagram {
	width: number;
	height: number;
	/** A data address of the picture in each theme. */
	pictures: Record<ThemeName, string>;
}

const THEMES: ThemeName[] = ['light', 'dark'];

/**
 * Draws a Mermaid diagram as a picture for each theme.
 *
 * This happens while the site is built, because the diagram has inline styles. The Content Security Policy forbids
 * those in a page but not inside a picture, and as a picture it cannot run scripts either. A picture cannot use the
 * site's font, so it is measured for Arial, which has close relatives of the same width everywhere.
 */
export async function drawDiagram(source: string): Promise<Diagram> {
	// Side by side, the boxes would be too small to read in a column of text.
	const upright = source.replace(/^flowchart LR$/m, 'flowchart TB');
	const pictures: Record<ThemeName, string> = { light: '', dark: '' };
	let [width, height] = [0, 0];
	for (const theme of THEMES) {
		const { background, surface, ink, muted } = PALETTES[theme];
		mermaid.initialize({
			securityLevel: 'strict',
			theme: 'base',
			themeVariables: {
				fontFamily: 'Arial, Helvetica, sans-serif',
				background,
				mainBkg: surface,
				clusterBkg: background,
				clusterBorder: muted,
				edgeLabelBackground: background,
				lineColor: muted,
				primaryColor: surface,
				primaryBorderColor: muted,
				primaryTextColor: ink,
				nodeTextColor: ink,
				textColor: ink,
				titleColor: ink,
				flowchartEdgeLabelColor: ink,
			},
		});
		const { svg } = await mermaid.render('diagram', upright);
		const size = /viewBox="\S+ \S+ (\S+) (\S+)"/.exec(svg);
		if (!size) throw new Error('Mermaid drew a diagram without a size');
		[width, height] = [Math.ceil(Number(size[1])), Math.ceil(Number(size[2]))];
		// Without a size of its own, some browsers draw a picture at 300 by 150.
		const sized = svg.replace('width="100%"', `width="${width}" height="${height}"`);
		pictures[theme] = `data:image/svg+xml,${encodeURIComponent(sized)}`;
	}
	return { width, height, pictures };
}
