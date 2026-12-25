// Finding a team on the home page. No runtime imports, so the tests run on plain Node.

export interface RecentTeam {
	id: number;
	name: string;
}

/** localStorage key for the teams opened last on this device */
export const RECENT_KEY = 'dmon-recent-teams';
const MAX_RECENT = 3;

const normalize = (text: string) => text.toLowerCase().replace(/[\s-]/g, '');

/** "u14b1" finds "U14B - 1" as well as "U14B1-indoor" */
export function matchesTeam(name: string, query: string): boolean {
	return normalize(name).includes(normalize(query));
}

export function addRecent(list: RecentTeam[], team: RecentTeam): RecentTeam[] {
	return [team, ...list.filter((t) => t.id !== team.id)].slice(0, MAX_RECENT);
}

/** Stored teams, ignoring unreadable data and (when given) IDs that aren't known any more */
export function parseRecent(json: string | null, known?: Set<number>): RecentTeam[] {
	let data: unknown;
	try {
		data = JSON.parse(json ?? '[]');
	} catch {
		return [];
	}
	if (!Array.isArray(data)) return [];
	return data.filter(
		(t): t is RecentTeam =>
			typeof t?.id === 'number' && typeof t?.name === 'string' && (!known || known.has(t.id))
	);
}
