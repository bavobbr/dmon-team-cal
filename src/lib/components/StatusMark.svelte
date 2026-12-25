<script lang="ts">
	import { STATUS_LABEL, type Status } from '$lib/attendance';

	let { status }: { status: Status } = $props();

	const SYMBOL: Record<Status, string> = { yes: '✓', no: '✕', excused: '✕', open: '?', none: '–' };
</script>

<span class="mark {status}" role="img" aria-label={STATUS_LABEL[status]}>{SYMBOL[status]}</span>

<style>
	.mark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		font-size: 0.8125rem;
		font-weight: 700;
		line-height: 1;
	}

	.yes {
		background: var(--status-yes);
		color: #fff;
	}

	.no {
		background: var(--status-no);
		color: #fff;
	}

	.excused {
		background: var(--status-excused);
		color: var(--color-text);
	}

	.open {
		background: var(--color-surface);
		border: 2px dashed var(--status-open);
		color: var(--status-open);
	}

	.none {
		color: var(--color-text-muted);
		font-weight: 400;
	}
</style>
