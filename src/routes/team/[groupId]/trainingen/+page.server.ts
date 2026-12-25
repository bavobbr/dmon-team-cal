import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { loadTrainingView } from '$lib/server/team-data';

export const load: PageServerLoad = async ({ params, url, parent }) => {
	const groupId = Number(params.groupId);
	if (isNaN(groupId)) throw error(400, 'Invalid group ID');

	const { team } = await parent();
	const season = url.searchParams.get('from') === 'season';
	try {
		// Teams outside the team list (e.g. an old bookmark) use the outdoor season
		const { columns, rows, view, incomplete } = await loadTrainingView(groupId, season, team?.indoor ?? false);
		return { columns, rows, view, incomplete, groupId, from: season ? 'season' : 'recent' };
	} catch (e) {
		// Twizzit answers 500 for a group that doesn't exist
		if (!team) {
			console.error(`[team] ${groupId} is not in the team list and could not be loaded:`, e);
			throw error(404, 'Team not found');
		}
		throw e;
	}
};
