// Saving copies when Hevy's free plan only holds 4 routines.
import test from 'node:test'; import assert from 'node:assert/strict';
import { slots, wanted, chooseCopies, handSteps } from '../public/saving.js';
const x = (id, sets, type = 'add') => ({ r: { id, title: id }, changes: [{ type, sets, template: { title: 'Lat Pulldown (Cable)' }, from: { title: 'Pull Up' }, existing: false }] });
const ids = a => a.map(y => y.r.id);

test('room is what is left of 4 on the free plan', () => {
  assert.deepEqual(slots({ have: 1, need: 2 }), { have: 1, need: 2, pro: false, room: 3, tight: false, short: false });
  assert.equal(slots({ have: 3, need: 2 }).room, 1); assert.equal(slots({ have: 3, need: 2 }).short, true); assert.equal(slots({ have: 2, need: 2 }).short, false);
  assert.equal(slots({ have: 4, need: 1 }).room, 0);
});
test('more than 4 routines means Pro unless they say otherwise', () => {
  assert.equal(slots({ have: 9, need: 3 }).short, false);
  const no = slots({ have: 9, need: 3, pro: false }); assert.equal(no.room, 0); assert.equal(no.short, true);
  assert.equal(slots({ have: 4, need: 3, pro: true }).short, false);
});
test('the biggest changes get the free spots, and a pick beats that', () => {
  const rs = [x('a', 2), x('b', 4), x('c', 3)];
  assert.deepEqual(ids(chooseCopies(rs, 1)), ['b']); assert.deepEqual(ids(chooseCopies(rs, 2)), ['b', 'c']); assert.deepEqual(ids(chooseCopies(rs, 0)), []);
  assert.deepEqual(ids(chooseCopies(rs, 1, new Map([['b', false], ['a', true]]))), ['a']); assert.equal(chooseCopies(rs, Infinity).length, 3);
  assert.equal(chooseCopies(rs, 1, new Map([['a', true], ['b', true], ['c', true]])).length, 1, 'never more than fit');
});
test('steps by hand cover adds, swaps and cuts', () => {
  assert.equal(handSteps([x('Push', 1), x('Pull', 3, 'swap'), x('Legs', 2, 'cut')]), 'Push\n- Add Lat Pulldown (Cable), 1 set of 10 to 15 reps\n\nPull\n- Swap Pull Up for Lat Pulldown (Cable), same sets\n\nLegs\n- Take 2 sets off Lat Pulldown (Cable)');
});
test('a new routine from hand logged days is only saved when ticked, and still has to fit', () => {
  const hand = { ...x('hand-legs', 6), hand: true }, rs = [x('a', 2), hand];
  assert.equal(wanted(hand), false); assert.equal(wanted(rs[0]), true); assert.deepEqual(ids(chooseCopies(rs, 4)), ['a']);
  const on = new Map([['hand-legs', true]]); assert.deepEqual(ids(chooseCopies(rs, 4, on)), ['a', 'hand-legs']); assert.deepEqual(ids(chooseCopies(rs, 1, on)), ['hand-legs']); assert.deepEqual(ids(chooseCopies(rs, 0, on)), []);
});
