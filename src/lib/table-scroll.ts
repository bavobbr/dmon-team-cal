/**
 * How far to scroll the attendance table sideways so the latest activity is
 * readable next to the names, which stay in place and cover what is under them.
 * The next activity is shown too when both fit. All sizes in pixels; `left` is
 * measured from the start of the table.
 */
export function latestScroll({ left, width, next, names, view }: {
	left: number;
	width: number;
	/** Width of the activity after the latest one, 0 when there is none */
	next: number;
	names: number;
	view: number;
}): number {
	const bothFit = width + next <= view - names;
	return Math.max(0, bothFit ? left + width + next - view : left - names);
}
