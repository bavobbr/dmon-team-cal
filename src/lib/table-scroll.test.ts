import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latestScroll } from './table-scroll.ts';

test('table scroll: a wide window shows the latest and the next activity on the right', () => {
	// Latest spans 1000-1130, next up to 1260
	assert.equal(latestScroll({ left: 1000, width: 130, next: 130, names: 200, view: 1000 }), 260);
});

test('table scroll: a phone shows the whole latest activity next to the names', () => {
	assert.equal(latestScroll({ left: 1000, width: 130, next: 130, names: 137, view: 325 }), 863);
});

test('table scroll: never negative when everything fits', () => {
	assert.equal(latestScroll({ left: 200, width: 130, next: 0, names: 200, view: 1000 }), 0);
});
