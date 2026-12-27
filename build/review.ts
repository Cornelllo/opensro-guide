/** Decides whether OpenSRO has changed enough since the last review for a person or agent to review the guide. */

/** What one version of OpenSRO holds: the hash of every file and folder, by path. A folder's hash covers its contents. */
export interface Snapshot {
	files: Map<string, string>;
	folders: Map<string, string>;
}

export interface Findings {
	/** Reasons to review the guide now. */
	reasons: string[];
	/** Files and folders behind the map's steps that changed. Common, so not a reason by itself. */
	changed: string[];
}

/** A new or missing folder directly in one of these means that a part of the system came or went. */
export const WATCHED_FOLDERS = [
	'apps',
	'apps/server/cmd/services',
	'apps/server/internal',
	'apps/client-next/src/engine',
	'apps/client-next/src/engine/runtime',
	'apps/client-next/src/engine/runtime/simulation/worker',
];

/** Without any other reason, the guide is due for a review after this long. */
export const MAX_AGE_DAYS = 90;

function foldersIn(parent: string, { folders }: Snapshot): string[] {
	return [...folders.keys()].filter((path) => path.startsWith(`${parent}/`) && !path.slice(parent.length + 1).includes('/'));
}

export function compare(before: Snapshot, now: Snapshot, mapPaths: string[], ageDays: number): Findings {
	const reasons: string[] = [];
	const hash = (path: string, { files, folders }: Snapshot): string | undefined => files.get(path) ?? folders.get(path);

	for (const path of mapPaths) if (!hash(path, now)) reasons.push(`The map links to ${path}, which is gone`);
	for (const parent of WATCHED_FOLDERS) {
		if (!now.folders.has(parent)) {
			reasons.push(`The folder ${parent} is gone`);
			continue;
		}
		const [old, current] = [foldersIn(parent, before), foldersIn(parent, now)];
		for (const path of current) if (!old.includes(path)) reasons.push(`New folder: ${path}`);
		for (const path of old) if (!current.includes(path)) reasons.push(`Removed folder: ${path}`);
	}
	if (ageDays >= MAX_AGE_DAYS) reasons.push(`The last review was ${ageDays} days ago`);

	const changed = mapPaths.filter((path) => hash(path, now) && hash(path, before) !== hash(path, now));
	return { reasons, changed };
}
