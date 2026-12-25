import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchesTeam, addRecent, parseRecent } from './teams.ts';

test('team filter: ignores case, spaces and dashes', () => {
	assert.ok(matchesTeam('U14B - 1', 'u14b1'));
	assert.ok(matchesTeam('U14B1-indoor', 'U14B 1'));
	assert.ok(!matchesTeam('U14G-1', 'u14b'));
});

test('team filter: a blank query matches every team', () => {
	assert.ok(matchesTeam('Dames', ' '));
});

const a = { id: 1, name: 'Dames' };
const b = { id: 2, name: 'Heren' };
const c = { id: 3, name: 'U14B - 1' };
const d = { id: 4, name: 'U14G-1' };

test('recent teams: newest first, without duplicates, at most three', () => {
	assert.deepEqual(addRecent([a, b, c], b), [b, a, c]);
	assert.deepEqual(addRecent([a, b, c], d), [d, a, b]);
});

const known = new Set([1, 2]);

test('recent teams: unreadable data counts as none', () => {
	assert.deepEqual(parseRecent(null, known), []);
	assert.deepEqual(parseRecent('{oops', known), []);
	assert.deepEqual(parseRecent('{"id":1}', known), []);
	assert.deepEqual(parseRecent('[null, 5, {"id":1}]', known), []);
});

test('recent teams: teams that no longer exist are dropped', () => {
	assert.deepEqual(parseRecent(JSON.stringify([a, { id: 99, name: 'Oud' }]), known), [a]);
});
