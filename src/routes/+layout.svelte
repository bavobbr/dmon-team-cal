<script lang="ts">
	import '../app.css';
	import type { Snippet } from 'svelte';
	import { navigating } from '$app/state';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<header>
	<a href="/" class="brand">D-Mon Hockey</a>
</header>
{#if navigating.to}
	<div class="loading" role="status" aria-label="Laden…"></div>
{/if}

<main>
	{@render children()}
</main>

<style>
	header {
		background: var(--color-header);
		padding: 0.75rem 1.5rem;
	}

	.brand {
		color: #ffffff;
		font-size: 1.1rem;
		font-weight: 700;
		letter-spacing: 0.02em;
		text-decoration: none;
	}

	.brand:hover {
		text-decoration: none;
		opacity: 0.85;
	}

	main {
		padding: 1rem 1.5rem 2rem;
	}

	/* Twizzit can take a few seconds: show that the tap was registered */
	.loading {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 20;
		height: 4px;
		background: linear-gradient(90deg, transparent, #7cc4ea, transparent) 0 0 / 50% 100% repeat-x;
		animation: slide 1s linear infinite;
	}

	@keyframes slide {
		to {
			background-position: 100% 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.loading {
			background: #7cc4ea;
			animation: none;
		}
	}

	@media (max-width: 699px) {
		header {
			padding: 0.375rem 1rem;
		}

		.brand {
			display: inline-block;
			padding: 0.625rem 0;
		}

		main {
			padding: 0.5rem 1rem 2rem;
		}
	}
</style>
