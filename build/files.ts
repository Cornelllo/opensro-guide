import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Where the saved guide comes from. */
export interface GuideSource {
	repository: string;
	commit: string;
	/** When that commit was made, as YYYY-MM-DD. */
	date: string;
}

/** The desert at the top of the page. */
export const SCENE_FILE = fileURLToPath(new URL('../src/scene.svg', import.meta.url));
export const GUIDE_FILE = fileURLToPath(new URL('../content/ARCHITECTURE.md', import.meta.url));
export const SOURCE_FILE = fileURLToPath(new URL('../content/source.json', import.meta.url));

export function readSource(): GuideSource {
	return JSON.parse(readFileSync(SOURCE_FILE, 'utf8')) as GuideSource;
}
