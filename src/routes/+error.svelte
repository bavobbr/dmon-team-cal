<script lang="ts">
	import { page } from '$app/state';

	const missing = $derived(page.status === 404 || page.status === 400);
</script>

<svelte:head>
	<title>Fout – D-Mon Hockey</title>
</svelte:head>

{#if missing}
	<h1>Pagina niet gevonden</h1>
	<p>Deze pagina bestaat niet (meer).</p>
{:else}
	<h1>Er ging iets mis</h1>
	<p>Deze pagina kon niet geladen worden. Twizzit antwoordt misschien niet.</p>
	<p><a href={page.url.pathname + page.url.search} data-sveltekit-reload>Opnieuw proberen</a></p>
{/if}
<p><a href="/">Naar alle ploegen</a></p>

<style>
	h1 {
		font-size: 1.5rem;
	}

	p a {
		display: inline-block;
		padding: 0.625rem 0;
	}
</style>
