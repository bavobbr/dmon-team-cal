import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statusOf, reasonOf, tally, groupPlayers, cardOrder, latestIndex } from './attendance.ts';

const att = (attendanceTypeId: number, comment: string | null = null) => ({
	contactId: 1,
	attendanceTypeId,
	attendanceTypeName: '',
	comment
});

test('status: absent with a reason differs from absent without one', () => {
	assert.equal(statusOf(att(42038)), 'no');
	assert.equal(statusOf(att(42038, 'Ziek')), 'excused');
});

test('status: a blank reason counts as no reason', () => {
	assert.equal(statusOf(att(42038, '   ')), 'no');
	assert.equal(reasonOf(att(42038, '   ')), null);
	assert.equal(reasonOf(att(42038, ' Ziek ')), 'Ziek');
});

test('status: not answered differs from not invited', () => {
	assert.equal(statusOf(att(42033)), 'open');
	assert.equal(statusOf(undefined), 'none');
	assert.equal(statusOf(att(42028)), 'yes');
});

test('tally: excused counts as absent, not invited counts nowhere', () => {
	assert.deepEqual(
		tally([att(42028), att(42038, 'Ziek'), att(42038), att(42033), undefined]),
		{ yes: 1, no: 2, open: 1 }
	);
});

test('groupPlayers: each invited player lands in exactly one group', () => {
	const row = (contactId: number, fullName: string, a?: ReturnType<typeof att>) => ({
		contactId,
		fullName,
		attendances: { 7: a }
	});
	const anna = row(1, 'Anna', att(42028));
	const bea = row(2, 'Bea', att(42038, 'Ziek'));
	const cleo = row(3, 'Cleo', att(42038));
	const dina = row(4, 'Dina', att(42033));
	const evi = row(5, 'Evi');
	const fien = row(6, 'Fien', att(42028, 'Komt later'));
	assert.deepEqual(groupPlayers([anna, bea, cleo, dina, evi, fien], 7), {
		open: [{ row: dina, reason: null }],
		absent: [{ row: bea, reason: 'Ziek' }, { row: cleo, reason: null }],
		present: [{ row: anna, reason: null }, { row: fien, reason: 'Komt later' }]
	});
});

const A = { start: '2027-01-01 14:00', isPast: true };
const B = { start: '2027-01-02 09:00', isPast: true };
const C = { start: '2027-01-03 14:00', isPast: false };
const D = { start: '2027-01-09 14:00', isPast: false };

test('cardOrder: upcoming soonest first, then past latest first', () => {
	assert.deepEqual(cardOrder([A, B, C, D]), [C, D, B, A]);
});

test('latestIndex: the last activity that already started', () => {
	assert.equal(latestIndex([A, B, C, D]), 1);
	assert.equal(latestIndex([C, D]), 0);
});
