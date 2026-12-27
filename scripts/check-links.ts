/** Fails if the built guide page, including its map, links to a file that OpenSRO has moved or deleted. Build first. */
import { readFileSync } from 'node:fs';
import { linkedPaths } from '../build/render.ts';
import { latestCommit, listTree } from './opensro.ts';

const tree = await listTree(await latestCommit());
const existing = new Set(tree.map(({ path }) => path));
const paths = linkedPaths(readFileSync('dist/index.html', 'utf8'));
if (paths.length === 0) throw new Error('Found no links to check in dist/index.html');
const missing = paths.filter((path) => !existing.has(path));
if (missing.length > 0) {
	console.error(`These links lead nowhere. Fix the map in index.html, or the guide in OpenSRO:\n${missing.join('\n')}`);
	process.exitCode = 1;
} else {
	console.log(`All ${paths.length} linked files exist.`);
}
