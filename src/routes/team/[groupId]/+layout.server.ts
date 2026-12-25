import type { LayoutServerLoad } from './$types';
import { fetchGroup } from '$lib/server/twizzit-api';

/** The team behind every page under /team/[groupId]; null when it isn't in the team list */
export const load: LayoutServerLoad = async ({ params }) => {
	return { team: (await fetchGroup(Number(params.groupId))) ?? null };
};
