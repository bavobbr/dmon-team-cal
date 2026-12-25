<script lang="ts">
	import { onMount } from 'svelte';
	import type { PageData } from './$types';
	import Exports from '$lib/components/Exports.svelte';
	import { RECENT_KEY, matchesTeam, parseRecent, type RecentTeam } from '$lib/teams';

	let { data }: { data: PageData } = $props();

	let query = $state('');
	let recent = $state<RecentTeam[]>([]);

	const filtering = $derived(query.trim() !== '');

	/** Sections and categories that still have a team matching the filter */
	const sections = $derived(
		data.sections
			.map((section) => ({
				...section,
				categories: section.categories
					.map((c) => ({ ...c, groups: c.groups.filter((g) => matchesTeam(g.name, query)) }))
					.filter((c) => c.groups.length > 0)
			}))
			.filter((section) => section.categories.length > 0)
	);

	onMount(() => {
		const known = new Set(
			data.sections.flatMap((s) => s.categories.flatMap((c) => c.groups.map((g) => g.id)))
		);
		try {
			recent = parseRecent(localStorage.getItem(RECENT_KEY), known);
		} catch {
			// Storage is blocked: no shortcuts
		}
	});
</script>

<svelte:head>
	<title>Ploegen – D-Mon Hockey</title>
</svelte:head>

<h1>Ploegen</h1>

{#if data.sections.length === 0}
	<p>Geen ploegen gevonden.</p>
{:else}
	<label class="filter">
		<span>Zoek je ploeg</span>
		<input type="search" bind:value={query} placeholder="bv. U14B" autocomplete="off" />
	</label>

	{#if recent.length > 0 && !filtering}
		<section>
			<h2>Laatst bekeken</h2>
			<ul>
				{#each recent as team (team.id)}
					<li><a href="/team/{team.id}">{team.name}</a></li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if sections.length === 0}
		<p>Geen ploeg gevonden voor “{query.trim()}”.</p>
	{/if}

	{#each sections as { key, title, categories } (key)}
		<div class="block">
			{#if title}
				<h2 class="section-title">{title}</h2>
			{/if}
			{#each categories as { categoryName, groups } (categoryName)}
				<section>
					<svelte:element this={title ? 'h3' : 'h2'}>{categoryName}</svelte:element>
					<ul>
						{#each groups as group (group.id)}
							<li><a href="/team/{group.id}">{group.name}</a></li>
						{/each}
					</ul>
				</section>
			{/each}

			{#if !filtering}
				<Exports section={key} />
			{/if}
		</div>
	{/each}
{/if}

<style>
	h1 {
		margin-bottom: 0.75rem;
		font-size: 1.5rem;
	}

	.filter {
		display: block;
		max-width: 24rem;
		margin-bottom: 1.5rem;
	}

	.filter span {
		display: block;
		margin-bottom: 0.25rem;
		font-weight: 600;
	}

	.filter input {
		width: 100%;
		min-height: 44px;
		padding: 0.5rem 0.75rem;
		border: 1px solid #8a919e;
		border-radius: var(--radius);
		background: var(--color-surface);
		color: inherit;
		font: inherit;
	}

	section {
		margin-bottom: 1.5rem;
	}

	h2,
	h3 {
		margin-bottom: 0.5rem;
		font-size: 1rem;
	}

	h2.section-title {
		margin-bottom: 1rem;
		font-size: 1.25rem;
	}

	ul {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	li a {
		display: inline-block;
		padding: 0.375rem 0.875rem;
		background: var(--color-surface);
		border: 1px solid #d1d5db;
		border-radius: var(--radius);
		transition: background 0.1s;
	}

	li a:hover {
		background: var(--color-hover);
		text-decoration: none;
	}

	@media (max-width: 699px) {
		li a {
			min-width: 44px;
			padding: 0.625rem 0.875rem;
		}
	}

	.block + .block {
		margin-top: 3rem;
		padding-top: 2rem;
		border-top: 1px solid var(--color-border);
	}
</style>
