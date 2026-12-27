import { expect, it } from 'vitest';
import { compare, MAX_AGE_DAYS, WATCHED_FOLDERS, type Snapshot } from '../../build/review';

const TICK = 'apps/server/internal/game/tick.go';

function snapshot(folders: string[] = [], tick = 'a'): Snapshot {
	return {
		files: new Map(tick ? [[TICK, tick]] : []),
		folders: new Map([...WATCHED_FOLDERS, 'apps/server/internal/game', ...folders].map((path) => [path, 'x'])),
	};
}

it('finds nothing when nothing changed', () => {
	expect(compare(snapshot(), snapshot(), [TICK], 1)).toEqual({ reasons: [], changed: [] });
});

it('mentions a changed file behind the map without calling for a review', () => {
	expect(compare(snapshot(), snapshot([], 'b'), [TICK], 1)).toEqual({ reasons: [], changed: [TICK] });
});

it('calls for a review when a file behind the map is gone', () => {
	expect(compare(snapshot(), snapshot([], ''), [TICK], 1).reasons).toEqual([`The map links to ${TICK}, which is gone`]);
});

it('calls for a review when a part of the system comes or goes, at any place it watches', () => {
	for (const parent of WATCHED_FOLDERS) {
		expect(compare(snapshot(), snapshot([`${parent}/new`]), [], 1).reasons).toEqual([`New folder: ${parent}/new`]);
		expect(compare(snapshot([`${parent}/old`]), snapshot(), [], 1).reasons).toEqual([`Removed folder: ${parent}/old`]);
	}
	expect(compare(snapshot(), snapshot(['apps/server/internal/game/feature']), [], 1).reasons).toEqual([]);
});

it('calls for a review when a watched folder itself is gone', () => {
	const now = snapshot();
	now.folders.delete('apps/server/internal');
	expect(compare(snapshot(), now, [], 1).reasons).toContain('The folder apps/server/internal is gone');
});

it('calls for a review when the last one is old', () => {
	expect(compare(snapshot(), snapshot(), [], MAX_AGE_DAYS).reasons).toHaveLength(1);
});
