/** Fetches the architecture guide from OpenSRO and saves it if it changed. Run by .github/workflows/update.yml. */
import { readFileSync, writeFileSync } from 'node:fs';
import { GUIDE_FILE, SOURCE_FILE, type GuideSource } from '../build/files.ts';
import { isGuide } from '../build/render.ts';
import { githubJson } from './github.ts';

const REPOSITORY = 'opensro-dev/opensro';
const PATH = 'docs/architecture/ARCHITECTURE.md';

interface Commit {
	sha: string;
	commit: { committer: { date: string } };
}

const [latest] = await githubJson<Commit[]>(
	`repos/${REPOSITORY}/commits?${new URLSearchParams({ sha: 'main', path: PATH, per_page: '1' })}`,
);
if (!latest) throw new Error(`${REPOSITORY} has no ${PATH}`);
const response = await fetch(`https://raw.githubusercontent.com/${REPOSITORY}/${latest.sha}/${PATH}`);
if (!response.ok) throw new Error(`Could not fetch the guide: HTTP ${response.status}`);
const markdown = await response.text();
if (!isGuide(markdown)) {
	throw new Error('The guide lost one of the sections listed in build/render.ts. The page keeps the last good version.');
}

if (markdown === readFileSync(GUIDE_FILE, 'utf8')) {
	console.log('The guide has not changed.');
} else {
	const source: GuideSource = { repository: REPOSITORY, commit: latest.sha, date: latest.commit.committer.date.slice(0, 10) };
	writeFileSync(GUIDE_FILE, markdown);
	writeFileSync(SOURCE_FILE, `${JSON.stringify(source, null, '\t')}\n`);
	console.log(`Saved the guide at ${latest.sha}.`);
}
