/**
 * Lists the files of OpenSRO's versions: from GitHub's API, or from the clone that OPENSRO_DIR names. The clone is for
 * places where the API cannot be used, and needs the full history: git clone --filter=blob:none.
 */
import { execFileSync } from 'node:child_process';
import { githubJson } from './github.ts';

const REPOSITORY = 'repos/opensro-dev/opensro';
const MAX_OUTPUT_BYTES = 256 * 1024 * 1024;

export interface TreeEntry {
	path: string;
	/** "blob" for a file, "tree" for a folder. */
	type: string;
	sha: string;
}

function git(directory: string, ...args: string[]): string {
	return execFileSync('git', ['-C', directory, ...args], { encoding: 'utf8', maxBuffer: MAX_OUTPUT_BYTES });
}

/** The commit that OpenSRO's main branch is at. In a clone, that is as of its last fetch. */
export async function latestCommit(): Promise<string> {
	const clone = process.env.OPENSRO_DIR;
	if (clone) return git(clone, 'rev-parse', 'origin/main').trim();
	return (await githubJson<{ sha: string }>(`${REPOSITORY}/commits/main`)).sha;
}

/** Every file and folder in one version. */
export async function listTree(commit: string): Promise<TreeEntry[]> {
	const clone = process.env.OPENSRO_DIR;
	if (clone) {
		const lines = git(clone, 'ls-tree', '-r', '-t', '-z', commit).split('\0').filter(Boolean);
		return lines.map((line) => {
			const tab = line.indexOf('\t');
			const [, type = '', sha = ''] = line.slice(0, tab).split(' ');
			return { path: line.slice(tab + 1), type, sha };
		});
	}
	const { tree, truncated } = await githubJson<{ tree: TreeEntry[]; truncated: boolean }>(`${REPOSITORY}/git/trees/${commit}?recursive=1`);
	if (truncated) throw new Error('GitHub shortened the list of files, so it cannot be used');
	return tree;
}
