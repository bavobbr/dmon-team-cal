<script lang="ts" generics="C extends { eventId: number; start: string; date: string; isPast: boolean; loaded: boolean }">
	import type { PlayerRow } from '$lib/types';
	import { cardOrder, groupPlayers, type PlayerAnswer, type Status } from '$lib/attendance';
	import StatusMark from './StatusMark.svelte';

	let {
		columns,
		rows,
		title,
		wide
	}: {
		columns: C[];
		rows: PlayerRow[];
		title: (col: C) => string;
		/** What stays visible next to the table on wide screens */
		wide: 'first' | 'none';
	} = $props();

	const cards = $derived(
		cardOrder(columns).map((col) => ({ col, groups: groupPlayers(rows, col.eventId) }))
	);
</script>

{#snippet group(label: string, status: Status, answers: PlayerAnswer[])}
	{#if answers.length > 0}
		<section class={status}>
			<!-- The heading says it already, so the mark is hidden from screen readers -->
			<h3><span aria-hidden="true"><StatusMark {status} /></span>{label}</h3>
			<ul>
				{#each answers as { row, reason } (row.contactId)}
					<li>{row.fullName}{#if reason}{' '}<span class="reason">– {reason}</span>{/if}</li>
				{/each}
			</ul>
		</section>
	{/if}
{/snippet}

<div class="cards wide-{wide}">
	{#each cards as { col, groups }, i (col.eventId)}
		<details open={i === 0}>
			<summary>
				<span class="date">{col.date}</span>
				<span class="title">{title(col)}</span>
				<span class="tally">
					{#if col.loaded}
						<span>{groups.present.length} aanwezig</span>
						<span>{groups.absent.length} afwezig</span>
						<span class:attention={groups.open.length > 0 && !col.isPast}>{groups.open.length} open</span>
					{:else}
						<span>Aanwezigheid niet geladen</span>
					{/if}
				</span>
			</summary>
			<div class="groups">
				{#if col.loaded}
					{@render group(col.isPast ? 'Geen antwoord' : 'Nog open', 'open', groups.open)}
					{@render group('Afwezig', 'no', groups.absent)}
					{@render group('Aanwezig', 'yes', groups.present)}
				{:else}
					<p>Twizzit gaf geen antwoord voor deze activiteit.</p>
				{/if}
			</div>
		</details>
	{/each}
</div>

<style>
	details {
		margin-bottom: 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background: var(--color-surface);
	}

	summary {
		position: relative;
		display: grid;
		padding: 0.75rem 2.5rem 0.75rem 1rem;
		cursor: pointer;
		list-style: none;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary::after {
		content: '▾';
		position: absolute;
		top: 0.75rem;
		right: 1rem;
		color: var(--color-text-muted);
	}

	details[open] > summary::after {
		content: '▴';
	}

	.date {
		font-size: 0.9375rem;
		color: var(--color-text-muted);
	}

	.title {
		font-size: 1.0625rem;
		font-weight: 600;
	}

	.tally {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.875rem;
		font-size: 0.9375rem;
		font-variant-numeric: tabular-nums;
	}

	.attention {
		font-weight: 700;
	}

	.groups {
		display: grid;
		gap: 0.875rem;
		padding: 0.75rem 1rem 1rem;
		border-top: 1px solid var(--color-border);
	}

	.groups p {
		margin: 0;
	}

	h3 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0 0 0.25rem;
		font-size: 0.9375rem;
	}

	ul {
		margin: 0;
		padding: 0 0 0 1.875rem;
		list-style: none;
	}

	li {
		padding: 0.125rem 0;
		overflow-wrap: anywhere;
	}

	.reason {
		color: var(--color-text-muted);
	}

	@media (min-width: 700px) {
		.wide-none,
		.wide-first details:not(:first-child) {
			display: none;
		}

		.wide-first details {
			max-width: 60rem;
			margin-bottom: 1.25rem;
		}

		.groups {
			display: flex;
			flex-wrap: wrap;
			gap: 1rem 2rem;
		}

		section {
			flex: 1 1 13rem;
		}

		/* The longest list: several columns, so the table stays close */
		.yes {
			flex: 3 1 24rem;
		}

		.yes ul {
			columns: 11rem;
		}
	}
</style>
