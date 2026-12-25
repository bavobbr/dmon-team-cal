<script lang="ts">
	let {
		groupId,
		tab,
		ranges,
		downloadHref = null
	}: {
		groupId: number;
		tab: 'matches' | 'trainings';
		/** Date range options for the current tab, e.g. Komend / Seizoen */
		ranges: Array<{ label: string; href: string; active: boolean }>;
		/** Excel download for the current view, or null to hide the button */
		downloadHref?: string | null;
	} = $props();
</script>

<div class="toolbar">
	<div class="toggle tabs">
		<a href="/team/{groupId}" class:active={tab === 'matches'} aria-current={tab === 'matches' ? 'page' : undefined}>Wedstrijden</a>
		<a href="/team/{groupId}/trainingen" class:active={tab === 'trainings'} aria-current={tab === 'trainings' ? 'page' : undefined}>Trainingen</a>
	</div>
	<div class="toggle">
		{#each ranges as range}
			<a href={range.href} class:active={range.active} aria-current={range.active ? 'true' : undefined}>{range.label}</a>
		{/each}
	</div>
	{#if downloadHref}
		<a href={downloadHref} class="download" aria-label="Download Excel" title="Download Excel">Excel</a>
	{/if}
</div>

<style>
	.toolbar {
		display: flex;
		align-items: center;
		gap: 0.75rem 1rem;
		margin-bottom: 1rem;
	}

	.toggle {
		display: flex;
		gap: 0;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		overflow: hidden;
		font-size: 0.9375rem;
	}

	.toggle a {
		padding: 0.375rem 0.875rem;
		background: var(--color-surface);
		text-decoration: none;
		color: inherit;
		transition: background 0.1s;
	}

	.toggle a:not(:last-child) {
		border-right: 1px solid var(--color-border);
	}

	.toggle a:hover:not(.active) {
		background: var(--color-hover);
	}

	.toggle a.active {
		background: var(--color-header);
		color: #fff;
	}

	.download {
		margin-left: auto;
		font-size: 0.9375rem;
		padding: 0.375rem 0.875rem;
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		text-decoration: none;
	}

	.download:hover {
		background: var(--color-hover);
		text-decoration: none;
	}

	.toolbar {
		flex-wrap: wrap;
	}

	.tabs a {
		font-weight: 600;
	}

	@media (max-width: 699px) {
		.toggle a,
		.download {
			padding-top: 0.6875rem;
			padding-bottom: 0.6875rem;
		}
	}
</style>
