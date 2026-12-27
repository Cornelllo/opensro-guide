/**
 * Says whether the guide is due for a review, as docs/guide-review.md describes. It changes nothing.
 *
 * With --reviewed, it records that the guide was reviewed against OpenSRO's current main branch.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { linkedPaths } from '../build/render.ts';
import { compare, type Snapshot } from '../build/review.ts';
import { githubJson } from './github.ts';

const REPOSITORY = 'repos/opensro-dev/opensro';
const REVIEW_FILE = fileURLToPath(new URL('../content/review.json', import.meta.url));
const PAGE_FILE = fileURLToPath(new URL('../index.html', import.meta.url));
const DAY_MS = 86_400_000;

interface Review {
	commit: string;
	/** When the guide was compared with that commit, as YYYY-MM-DD. */
	date: string;
}

async function snapshot(commit: string): Promise<Snapshot> {
	const { tree, truncated } = await githubJson<{ tree: { path: string; type: string; sha: string }[]; truncated: boolean }>(
		`${REPOSITORY}/git/trees/${commit}?recursive=1`,
	);
	if (truncated) throw new Error('GitHub shortened the list of files, so the versions cannot be compared');
	const entries = (type: string): Map<string, string> =>
		new Map(tree.filter((entry) => entry.type === type).map(({ path, sha }) => [path, sha]));
	return { files: entries('blob'), folders: entries('tree') };
}

const { sha: latest } = await githubJson<{ sha: string }>(`${REPOSITORY}/commits/main`);
if (process.argv.includes('--reviewed')) {
	const review: Review = { commit: latest, date: new Date().toISOString().slice(0, 10) };
	writeFileSync(REVIEW_FILE, `${JSON.stringify(review, null, '\t')}\n`);
	console.log(`Recorded a review against OpenSRO ${latest}.`);
} else {
	const review = JSON.parse(readFileSync(REVIEW_FILE, 'utf8')) as Review;
	const [before, now] = await Promise.all([snapshot(review.commit), snapshot(latest)]);
	const age = Math.floor((Date.now() - Date.parse(review.date)) / DAY_MS);
	const { reasons, changed } = compare(before, now, linkedPaths(readFileSync(PAGE_FILE, 'utf8')), age);
	console.log(
		`Last review: ${review.date}. Changes since then: https://github.com/opensro-dev/opensro/compare/${review.commit}...${latest}`,
	);
	if (changed.length > 0)
		console.log(`\nChanged behind the map's steps, which is normal by itself:\n${changed.map((path) => `- ${path}`).join('\n')}`);
	console.log(
		reasons.length > 0
			? `\nREVIEW DUE. Ask the user, as docs/guide-review.md says:\n${reasons.map((reason) => `- ${reason}`).join('\n')}`
			: '\nNo review is due.',
	);
}
