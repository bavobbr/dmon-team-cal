<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import { RECENT_KEY, addRecent, parseRecent } from '$lib/teams';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	// Remember the team for "Laatst bekeken" on the home page
	$effect(() => {
		if (!data.team) return;
		const { id, name } = data.team;
		try {
			const recent = addRecent(parseRecent(localStorage.getItem(RECENT_KEY)), { id, name });
			localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
		} catch {
			// Storage is blocked or full: the shortcut just stays away
		}
	});
</script>

<a href="/" class="back">← Ploegen</a>
<div class="heading">
	<h1>{data.team?.name ?? 'Onbekende ploeg'}</h1>
	{#if data.team}
		<span class="category">{data.team.categoryName}</span>
	{/if}
</div>

{@render children()}

<style>
	.back {
		display: inline-block;
		padding: 0.25rem 0;
		font-size: 0.9375rem;
	}

	.heading {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.75rem;
		margin-bottom: 0.75rem;
	}

	h1 {
		margin: 0;
		font-size: 1.5rem;
		line-height: 1.3;
	}

	.category {
		color: var(--color-text-muted);
	}

	@media (max-width: 699px) {
		.back {
			padding: 0.6875rem 0;
		}
	}
</style>
