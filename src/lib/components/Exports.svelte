<script lang="ts">
	import { onDestroy } from 'svelte';

	let { section }: { section: 'outdoor' | 'indoor' } = $props();

	type Kind = 'match' | 'training';

	const FILES = {
		outdoor: {
			match: 'aanwezigheid-alle-ploegen.xlsx',
			training: 'trainingen-alle-ploegen.xlsx',
			roster: 'spelerslijst.xlsx'
		},
		indoor: {
			match: 'aanwezigheid-indoor.xlsx',
			training: 'trainingen-indoor.xlsx',
			roster: 'spelerslijst-indoor.xlsx'
		}
	};

	let dialog: HTMLDialogElement;
	let source: EventSource | null = null;

	let status = $state<'running' | 'incomplete' | 'error'>('running');
	let kind = $state<Kind>('match');
	let done = $state(0);
	let total = $state(0);
	/** Teams missing from the file, and teams with activities missing */
	let failed = $state<string[]>([]);
	let incomplete = $state<string[]>([]);

	// Leaving the page stops the export, like closing the window does
	onDestroy(stop);

	function start(which: Kind) {
		kind = which;
		status = 'running';
		done = 0;
		total = 0;
		failed = [];
		incomplete = [];
		if (!dialog.open) dialog.showModal();

		source = new EventSource(`/download/all?kind=${which}&section=${section}`);
		source.onmessage = (e) => {
			const msg = JSON.parse(e.data);
			if (msg.type === 'start') {
				total = msg.total;
			} else if (msg.type === 'progress') {
				done = msg.done;
			} else if (msg.type === 'done') {
				stop();
				save(msg.file, FILES[section][which]);
				failed = msg.failed;
				incomplete = msg.incomplete;
				if (failed.length + incomplete.length > 0) status = 'incomplete';
				else dialog.close();
			} else if (msg.type === 'error') {
				fail();
			}
		};
		// Without this the browser would silently start the whole export again
		source.onerror = fail;
	}

	function stop() {
		source?.close();
		source = null;
	}

	function fail() {
		stop();
		status = 'error';
	}

	function save(base64: string, filename: string) {
		const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
		const blob = new Blob([bytes], {
			type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
		});
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = filename;
		a.click();
		URL.revokeObjectURL(url);
	}
</script>

<details>
	<summary>Excel-exports</summary>
	<div class="actions">
		<button type="button" onclick={() => start('match')}>Alle wedstrijden</button>
		<button type="button" onclick={() => start('training')}>Alle trainingen</button>
		<a href="/download/roster?section={section}" download={FILES[section].roster}>Spelerslijst</a>
	</div>
</details>

<!-- Closing it any way, Escape included, stops a running export -->
<dialog bind:this={dialog} onclose={stop} aria-labelledby="export-title-{section}">
	{#if status === 'running'}
		<h2 id="export-title-{section}">Excel-bestand maken…</h2>
		<progress value={done} max={total || 1}></progress>
		<p role="status">{done} van {total} ploegen</p>
		<div class="actions">
			<button type="button" onclick={() => dialog.close()}>Annuleren</button>
		</div>
	{:else if status === 'incomplete'}
		<h2 id="export-title-{section}">Het bestand is niet volledig</h2>
		<div role="alert">
			{#if failed.length > 0}
				<p>Niet in het bestand, want niet geladen: {failed.join(', ')}.</p>
			{/if}
			{#if incomplete.length > 0}
				<p>Hier ontbreken activiteiten of aanwezigheden: {incomplete.join(', ')}.</p>
			{/if}
		</div>
		<div class="actions">
			<button type="button" onclick={() => start(kind)}>Opnieuw proberen</button>
			<button type="button" onclick={() => dialog.close()}>Sluiten</button>
		</div>
	{:else}
		<h2 id="export-title-{section}">De export is mislukt</h2>
		<p role="alert">Twizzit antwoordt misschien niet.</p>
		<div class="actions">
			<button type="button" onclick={() => start(kind)}>Opnieuw proberen</button>
			<button type="button" onclick={() => dialog.close()}>Sluiten</button>
		</div>
	{/if}
</dialog>

<style>
	summary {
		display: inline-block;
		padding: 0.375rem 0;
		color: var(--color-primary);
		cursor: pointer;
	}

	summary::before {
		content: '▸ ';
	}

	details[open] > summary::before {
		content: '▾ ';
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 0.5rem;
	}

	.actions button,
	.actions a {
		padding: 0.375rem 0.875rem;
		background: var(--color-surface);
		border: 1px solid #d1d5db;
		border-radius: var(--radius);
		color: var(--color-primary);
		font: inherit;
		cursor: pointer;
	}

	.actions button:hover,
	.actions a:hover {
		background: var(--color-hover);
		text-decoration: none;
	}

	dialog {
		width: min(26rem, calc(100vw - 2rem));
		padding: 1.5rem;
		border: 0;
		border-radius: var(--radius);
		color: inherit;
	}

	dialog::backdrop {
		background: rgba(0, 0, 0, 0.45);
	}

	h2 {
		font-size: 1.125rem;
	}

	progress {
		width: 100%;
	}

	p {
		margin: 0.5rem 0 1rem;
	}

	@media (max-width: 699px) {
		summary,
		.actions button,
		.actions a {
			padding-top: 0.625rem;
			padding-bottom: 0.625rem;
		}
	}
</style>
