<script lang="ts" generics="C extends { eventId: number; isPast: boolean; loaded: boolean }">
	import type { Snippet } from 'svelte';
	import type { PlayerRow } from '$lib/types';
	import { STATUS_LABEL, latestIndex, reasonOf, statusOf, tally } from '$lib/attendance';
	import { latestScroll } from '$lib/table-scroll';
	import Legend from './Legend.svelte';
	import StatusMark from './StatusMark.svelte';

	let {
		columns,
		rows,
		header,
		emptyText,
		counts = () => true,
		dimmed = () => false,
		showRate = false,
		scrollToLatest = false
	}: {
		columns: C[];
		rows: PlayerRow[];
		/** Content of one activity's column header */
		header: Snippet<[C]>;
		/** Shown instead of the table when there are no columns */
		emptyText: string;
		/** Whether a column counts towards the per-player totals and rate */
		counts?: (col: C) => boolean;
		/** Whether a column is shown greyed out (e.g. a planned training) */
		dimmed?: (col: C) => boolean;
		/** Adds a "% aanwezig" column computed from the counted columns */
		showRate?: boolean;
		/** Opens scrolled to the last activity that already started */
		scrollToLatest?: boolean;
	} = $props();

	const FOOTER = [
		{ key: 'yes', label: 'Aanwezig' },
		{ key: 'no', label: 'Afwezig' },
		{ key: 'open', label: 'Nog open' }
	] as const;

	const countedColumns = $derived(columns.filter(counts));
	const upcomingColumns = $derived(columns.filter((col) => !col.isPast));
	const columnTallies = $derived(
		columns.map((col) => tally(rows.map((row) => row.attendances[col.eventId])))
	);

	function rate(t: { yes: number; no: number; open: number }): string {
		const total = t.yes + t.no + t.open;
		return total === 0 ? '—' : `${Math.round((t.yes / total) * 100)}%`;
	}

	let wrapper = $state<HTMLDivElement>();

	// The season opens at the latest activity, every other view at its first one.
	// Set both, because this table stays when the visitor switches between them.
	$effect(() => {
		if (!wrapper) return;
		const headers = wrapper.querySelectorAll<HTMLElement>('thead .match-col');
		const index = latestIndex(columns);
		const latest = headers[index];
		if (!scrollToLatest || !latest) {
			wrapper.scrollLeft = 0;
			return;
		}
		const start = wrapper.getBoundingClientRect().left + wrapper.clientLeft - wrapper.scrollLeft;
		wrapper.scrollLeft = latestScroll({
			left: latest.getBoundingClientRect().left - start,
			width: latest.offsetWidth,
			next: headers[index + 1]?.offsetWidth ?? 0,
			names: wrapper.querySelector<HTMLElement>('thead .player-name')?.offsetWidth ?? 0,
			view: wrapper.clientWidth
		});
	});

	// The reason for an absence, on hover, focus or tap. A fixed-position bubble
	// avoids being clipped by the scrolling table wrapper.
	let tip = $state<{ text: string; mark: HTMLElement; x: number; y: number; below: boolean } | null>(null);
	let tipWidth = $state(0);
	let windowWidth = $state(0);

	const MARGIN = 8;
	/** Centered on the mark, but never past the edge of the window */
	const tipX = $derived(
		tip
			? Math.max(MARGIN + tipWidth / 2, Math.min(tip.x, windowWidth - MARGIN - tipWidth / 2))
			: 0
	);

	function showTip(event: Event, text: string) {
		placeTip(event.currentTarget as HTMLElement, text);
	}

	function placeTip(mark: HTMLElement, text: string) {
		const rect = mark.getBoundingClientRect();
		// Flip under the mark when there is no room for the bubble above it
		const below = rect.top < 60;
		tip = { text, mark, x: rect.left + rect.width / 2, y: below ? rect.bottom : rect.top, below };
	}

	function hideTip() {
		tip = null;
	}

	/** Keep the bubble at its mark while scrolling, until the mark is out of view */
	function followMark() {
		if (!tip || !wrapper) return;
		const mark = tip.mark.getBoundingClientRect();
		const area = wrapper.getBoundingClientRect();
		const visible =
			mark.right > area.left && mark.left < area.right &&
			mark.bottom > Math.max(area.top, 0) && mark.top < Math.min(area.bottom, window.innerHeight);
		if (visible) placeTip(tip.mark, tip.text);
		else hideTip();
	}
</script>

<svelte:window bind:innerWidth={windowWidth} onscroll={followMark} />

{#if columns.length === 0}
	<p class="empty">{emptyText}</p>
{:else}
	<Legend />
	<div class="table-wrapper" bind:this={wrapper} onscroll={followMark}>
		<table>
			<thead>
				<tr>
					<th class="player-name">Speler</th>
					{#each columns as col}
						<th class="match-col" class:dimmed={dimmed(col)}>
							{@render header(col)}
							{#if !col.loaded}<span class="not-loaded">Niet geladen</span>{/if}
						</th>
					{/each}
					<th class="total first">Aanw.</th>
					<th class="total">Afw.</th>
					<th class="total">Open</th>
					{#if showRate}
						<th class="total">%</th>
					{/if}
				</tr>
			</thead>
			<tbody>
				{#each rows as row}
					{@const t = tally(countedColumns.map((col) => row.attendances[col.eventId]))}
					{@const toAnswer = tally(upcomingColumns.map((col) => row.attendances[col.eventId])).open}
					<tr>
						<th scope="row" class="player-name">
							{row.fullName}
							{#if toAnswer > 0}<span class="open-count">{toAnswer} open</span>{/if}
						</th>
						{#each columns as col}
							{@const att = row.attendances[col.eventId]}
							{@const status = statusOf(att)}
							{@const why = reasonOf(att)}
							{@const label = col.loaded ? STATUS_LABEL[status] : 'Niet geladen'}
							<td class:dimmed={dimmed(col)} title={why ? undefined : label}>
								{#if !col.loaded}
									<span class="visually-hidden">{label}</span>
								{:else if why}
									{@const text = `${STATUS_LABEL[status]}: ${why}`}
									<button
										type="button"
										aria-label={text}
										onmouseenter={(e) => showTip(e, text)}
										onmouseleave={hideTip}
										onfocus={(e) => showTip(e, text)}
										onblur={hideTip}
										onclick={(e) => showTip(e, text)}
									>
										<StatusMark {status} />
									</button>
								{:else}
									<StatusMark {status} />
								{/if}
							</td>
						{/each}
						<td class="total first">{t.yes}</td>
						<td class="total">{t.no}</td>
						<td class="total">{t.open}</td>
						{#if showRate}
							<td class="total">{rate(t)}</td>
						{/if}
					</tr>
				{/each}
			</tbody>
			<tfoot>
				{#each FOOTER as { key, label }}
					<tr>
						<th scope="row" class="player-name">{label}</th>
						{#each columns as col, i}
							<td class="total" class:dimmed={dimmed(col)}>{col.loaded ? columnTallies[i][key] : ''}</td>
						{/each}
						<td class="first" colspan={showRate ? 4 : 3}></td>
					</tr>
				{/each}
			</tfoot>
		</table>
	</div>
{/if}

{#if tip}
	<div
		class="tip"
		class:below={tip.below}
		style="left: {tipX}px; top: {tip.y}px"
		role="tooltip"
		bind:offsetWidth={tipWidth}
	>
		{tip.text}
	</div>
{/if}

<style>
	.empty {
		color: var(--color-text-muted);
	}

	/* Scrolls both ways by itself, so the dates and names can stay in view */
	.table-wrapper {
		width: fit-content;
		max-width: 100%;
		max-height: 85dvh;
		overflow: auto;
		/* Keyboard focus lands beside the names and under the dates, not behind them */
		scroll-padding: 5rem 0.5rem 0.5rem 15rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background: var(--color-surface);
	}

	/* Collapsed borders do not move along with sticky cells */
	table {
		border-collapse: separate;
		border-spacing: 0;
	}

	th,
	td {
		padding: 0.375rem 0.625rem;
		border-bottom: 1px solid var(--color-border);
		background: var(--color-surface);
		text-align: center;
		font-size: 0.875rem;
		font-weight: 400;
	}

	thead th {
		position: sticky;
		top: 0;
		z-index: 2;
		background: #f3f4f6;
		border-bottom: 2px solid #d1d5db;
		font-weight: 600;
		vertical-align: bottom;
	}

	.player-name {
		position: sticky;
		left: 0;
		z-index: 1;
		min-width: 11rem;
		border-right: 2px solid #d1d5db;
		text-align: left;
		font-size: 0.9375rem;
		white-space: nowrap;
	}

	thead .player-name {
		z-index: 3;
	}

	.open-count {
		margin-left: 0.25rem;
		padding: 0 0.375rem;
		border: 1px dashed var(--status-open);
		border-radius: 999px;
		color: var(--status-open);
		font-size: 0.8125rem;
		white-space: nowrap;
	}

	.match-col {
		min-width: 7rem;
		white-space: nowrap;
	}

	.match-col :global(.match-date),
	.match-col :global(.match-opp),
	.match-col :global(.match-venue) {
		display: block;
		font-size: 0.8125rem;
	}

	.match-col :global(.match-opp),
	.match-col :global(.match-venue) {
		color: var(--color-text-muted);
		font-weight: 400;
	}

	td button {
		display: inline-flex;
		padding: 0.25rem;
		border: 0;
		background: none;
		cursor: pointer;
	}

	tbody tr:hover > * {
		background: var(--color-hover);
	}

	tfoot > tr > * {
		background: #f3f4f6;
		font-weight: 600;
	}

	tfoot tr:first-child > * {
		border-top: 2px solid #d1d5db;
	}

	tfoot tr:last-child > * {
		border-bottom: 0;
	}

	.total {
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.first {
		border-left: 2px solid #d1d5db;
	}

	/* Planned activities: what players answered in advance, not yet counted */
	.dimmed {
		color: var(--color-text-muted);
	}

	tbody .dimmed {
		background: #eceef1;
	}

	.not-loaded {
		display: block;
		color: var(--status-no);
		font-size: 0.8125rem;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	.tip {
		position: fixed;
		z-index: 10;
		transform: translate(-50%, -100%);
		margin-top: -8px;
		width: max-content;
		max-width: min(16rem, calc(100vw - 1rem));
		padding: 0.375rem 0.625rem;
		border-radius: var(--radius);
		background: var(--color-header);
		color: #fff;
		font-size: 0.875rem;
		line-height: 1.35;
		overflow-wrap: anywhere;
		pointer-events: none;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
	}

	.tip.below {
		transform: translate(-50%, 0);
		margin-top: 8px;
	}

	@media print {
		.table-wrapper {
			max-height: none;
			overflow: visible;
		}
	}

	@media (max-width: 699px) {
		.table-wrapper {
			scroll-padding-left: 9rem;
		}

		.player-name {
			min-width: 8.5rem;
			max-width: 8.5rem;
			white-space: normal;
		}

		td button {
			padding: 0.6875rem;
			margin: -0.375rem 0;
		}
	}
</style>
