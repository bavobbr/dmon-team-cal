<script lang="ts">
	import { STATUS_LABEL, type Status } from '$lib/attendance';
	import StatusMark from './StatusMark.svelte';

	const STATUSES = Object.keys(STATUS_LABEL) as Status[];
</script>

<ul class="legend" aria-label="Legende">
	{#each STATUSES as status}
		<!-- The label is written out, so the mark itself is hidden from screen readers -->
		<li><span aria-hidden="true"><StatusMark {status} /></span>{STATUS_LABEL[status]}</li>
	{/each}
</ul>

<style>
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem 1rem;
		margin: 0 0 0.75rem;
		padding: 0;
		list-style: none;
		font-size: 0.875rem;
		color: var(--color-text-muted);
	}

	li {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}
</style>
