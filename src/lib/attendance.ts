import type { Attendance, PlayerRow } from './types';

// What an attendance record means, shared by the table, the cards and the
// legend. No runtime imports, so the tests run on plain Node.

const YES = 42028, UNDECIDED = 42033, NO = 42038;

export type Status = 'yes' | 'no' | 'excused' | 'open' | 'none';

export interface Tally {
	yes: number;
	/** Every absence, with or without a reason */
	no: number;
	open: number;
}

export const STATUS_LABEL: Record<Status, string> = {
	yes: 'Aanwezig',
	no: 'Afwezig',
	excused: 'Afwezig met reden',
	open: 'Nog open',
	none: 'Niet uitgenodigd'
};

/** The reason the player typed in Twizzit, or null when there is none */
export function reasonOf(att: Attendance | undefined): string | null {
	return att?.comment?.trim() || null;
}

export function statusOf(att: Attendance | undefined): Status {
	switch (att?.attendanceTypeId) {
		case YES:
			return 'yes';
		case NO:
			return reasonOf(att) ? 'excused' : 'no';
		case UNDECIDED:
			return 'open';
		default:
			return 'none';
	}
}

export function tally(atts: Iterable<Attendance | undefined>): Tally {
	const result: Tally = { yes: 0, no: 0, open: 0 };
	for (const att of atts) {
		const status = statusOf(att);
		if (status === 'yes') result.yes++;
		else if (status === 'no' || status === 'excused') result.no++;
		else if (status === 'open') result.open++;
	}
	return result;
}

export interface PlayerAnswer {
	row: PlayerRow;
	/** Also possible without an absence, e.g. "komt later" */
	reason: string | null;
}

export type PlayerGroups = Record<'open' | 'absent' | 'present', PlayerAnswer[]>;

/** The players invited to one activity, grouped by their answer */
export function groupPlayers(rows: PlayerRow[], eventId: number): PlayerGroups {
	const groups: PlayerGroups = { open: [], absent: [], present: [] };
	for (const row of rows) {
		const att = row.attendances[eventId];
		const status = statusOf(att);
		const answer = { row, reason: reasonOf(att) };
		if (status === 'yes') groups.present.push(answer);
		else if (status === 'no' || status === 'excused') groups.absent.push(answer);
		else if (status === 'open') groups.open.push(answer);
	}
	return groups;
}

/** Upcoming activities first, soonest on top; then the past ones, latest on top */
export function cardOrder<C extends { start: string; isPast: boolean }>(columns: C[]): C[] {
	const byStart = [...columns].sort((a, b) => a.start.localeCompare(b.start));
	return [...byStart.filter((c) => !c.isPast), ...byStart.filter((c) => c.isPast).reverse()];
}

/** Index of the last activity that already started; 0 when none has */
export function latestIndex(columns: { isPast: boolean }[]): number {
	return Math.max(0, columns.findLastIndex((c) => c.isPast));
}
