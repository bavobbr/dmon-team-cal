import type { RequestHandler } from './$types';
import { fetchGroups } from '$lib/server/twizzit-api';
import { loadTeamData, loadTrainingData, type TeamData, type TrainingData } from '$lib/server/team-data';
import {
	buildTeamSheet,
	buildTrainingSheet,
	buildTrainingDataSheet,
	buildMatchDataSheet,
	type TrainingDataTeam,
	type MatchDataTeam
} from '$lib/server/xlsx-builder';
import { getSeasonRange } from '$lib/server/season';
import XLSX from 'xlsx-js-style';

function sanitizeSheetName(name: string): string {
	return name.replace(/[/\\?*[\]:]/g, '').slice(0, 31);
}

export const GET: RequestHandler = async ({ url }) => {
	const kind = url.searchParams.get('kind') === 'training' ? 'training' : 'match';
	// Outdoor unless asked otherwise, so old links keep their meaning
	const indoor = url.searchParams.get('section') === 'indoor';

	const encoder = new TextEncoder();
	let cancelled = false;

	const stream = new ReadableStream({
		async start(controller) {
			function send(data: object) {
				if (!cancelled) controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
			}

			try {
				const groups = (await fetchGroups()).filter((g) => g.indoor === indoor);
				const range = getSeasonRange(indoor);
				send({ type: 'start', total: groups.length });

				const results: Array<TeamData | TrainingData> = new Array(groups.length);
				const failed = new Set<number>();
				let done = 0;

				await Promise.allSettled(
					groups.map(async (group, i) => {
						try {
							results[i] = kind === 'training'
								? await loadTrainingData(group.id, range)
								: await loadTeamData(group.id, range);
						} catch (e) {
							console.error(`[export] ${group.name} failed:`, e);
							failed.add(group.id);
							results[i] = { columns: [], rows: [], incomplete: false };
						}
						done++;
						send({ type: 'progress', done, total: groups.length, current: group.name });
					})
				);

				if (cancelled) return;
				if (groups.length > 0 && failed.size === groups.length) {
					throw new Error('no team could be loaded');
				}

				// Build workbook
				const wb = XLSX.utils.book_new();

				// One flat sheet with every team first, for analysis in other tools
				const teams = groups.map((group, i) => ({
					teamId: group.id,
					teamName: group.name,
					...results[i]
				}));
				const data = kind === 'training'
					? buildTrainingDataSheet(teams as TrainingDataTeam[])
					: buildMatchDataSheet(teams as MatchDataTeam[]);
				XLSX.utils.book_append_sheet(wb, data, 'Data');

				for (let i = 0; i < groups.length; i++) {
					const { rows } = results[i];
					if (rows.length === 0) continue;
					const ws = kind === 'training'
						? buildTrainingSheet((results[i] as TrainingData).columns, rows)
						: buildTeamSheet((results[i] as TeamData).columns, rows);
					XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName(groups[i].name));
				}

				const base64: string = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
				send({
					type: 'done',
					file: base64,
					// Named in the browser: these teams are missing from the file
					failed: groups.filter((g) => failed.has(g.id)).map((g) => g.name),
					// In the file, but some of their activities could not be loaded
					incomplete: groups.filter((_, i) => results[i].incomplete).map((g) => g.name)
				});
			} catch (e) {
				console.error('[export] failed:', e);
				send({ type: 'error' });
			}
			if (!cancelled) controller.close();
		},
		cancel() {
			cancelled = true;
		}
	});

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache',
			'Connection': 'keep-alive'
		}
	});
};
