// Which activities a team page shows. No runtime imports, so the tests run on plain Node.

/** The default range, the latest activities instead, or the whole season */
export type View = 'default' | 'fallback' | 'season';

/**
 * Keep the default range when it has something to show, otherwise load the
 * latest activities. When there are none either, the default stays, empty.
 */
export async function orLatest<T extends { columns: unknown[] }>(
	current: T,
	hasSomething: (data: T) => boolean,
	loadLatest: () => Promise<T>
): Promise<T & { view: View }> {
	if (hasSomething(current)) return { ...current, view: 'default' };
	const latest = await loadLatest();
	return latest.columns.length > 0 ? { ...latest, view: 'fallback' } : { ...current, view: 'default' };
}
