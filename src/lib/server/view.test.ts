import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orLatest } from './view.ts';

const played = { columns: [{ isPast: true }] };
const planned = { columns: [{ isPast: true }, { isPast: false }] };
const latest = { columns: [{ isPast: true }, { isPast: true }, { isPast: true }] };
const none = { columns: [] as { isPast: boolean }[] };

const hasUpcoming = (d: { columns: { isPast: boolean }[] }) => d.columns.some((c) => !c.isPast);

test('view: a match still to come keeps the default view, without loading more', async () => {
	const view = await orLatest(planned, hasUpcoming, () => assert.fail('must not load the latest'));
	assert.deepEqual(view, { ...planned, view: 'default' });
});

test('view: only a match that started earlier today falls back to the latest', async () => {
	assert.deepEqual(await orLatest(played, hasUpcoming, async () => latest), { ...latest, view: 'fallback' });
});

test('view: nothing at all stays the empty default view', async () => {
	assert.deepEqual(await orLatest(none, hasUpcoming, async () => none), { ...none, view: 'default' });
});
