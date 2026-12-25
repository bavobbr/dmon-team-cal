<script lang="ts">
	import type { PageData } from './$types';
	import ActivityCards from '$lib/components/ActivityCards.svelte';
	import AttendanceTable from '$lib/components/AttendanceTable.svelte';
	import TeamToolbar from '$lib/components/TeamToolbar.svelte';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{data.team?.name ?? 'Onbekende ploeg'} – Wedstrijden</title>
</svelte:head>

<TeamToolbar
	groupId={data.groupId}
	tab="matches"
	ranges={[
		{ label: 'Komend', href: `/team/${data.groupId}`, active: data.from === 'today' },
		{ label: 'Seizoen', href: `/team/${data.groupId}?from=season`, active: data.from === 'season' }
	]}
	downloadHref={data.columns.length > 0 ? `/team/${data.groupId}/download?from=${data.from}` : null}
/>

{#if data.incomplete}
	<p class="notice">
		Een deel van de gegevens kon niet geladen worden uit Twizzit. Herlaad de pagina om het opnieuw te proberen.
	</p>
{/if}

{#if data.view === 'fallback'}
	<p class="notice">
		Geen wedstrijden meer gepland in {data.team?.indoor ? 'dit indoorseizoen' : 'deze seizoenshelft'}. Dit waren de laatste.
	</p>
{/if}

{#if data.view !== 'season'}
	<ActivityCards
		columns={data.columns}
		rows={data.rows}
		title={(col) => `${col.opponent} · ${col.isHome ? 'Thuis' : 'Uit'}`}
		wide={data.columns.some((col) => !col.isPast) ? 'first' : 'none'}
	/>
{/if}

<div class:wide-only={data.view !== 'season' && data.columns.length > 0}>
	<AttendanceTable
		columns={data.columns}
		rows={data.rows}
		emptyText={data.view === 'season'
			? 'Geen wedstrijden gevonden in dit seizoen voor deze ploeg.'
			: 'Geen komende wedstrijden gevonden voor deze ploeg.'}
		scrollToLatest={data.from === 'season'}
	>
		{#snippet header(col)}
			<span class="match-date">{col.date}</span>
			<span class="match-opp">{col.opponent}</span>
			<span class="match-venue">{col.isHome ? 'Thuis' : 'Uit'}</span>
		{/snippet}
	</AttendanceTable>
</div>
