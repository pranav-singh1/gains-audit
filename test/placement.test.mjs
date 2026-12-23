// Where added sets go. Leg work belongs on days with leg work.
import test from 'node:test'; import assert from 'node:assert/strict';
import { audit, plan, routineCopy, leftovers, credit, ADD_CAP, LIFT_CAP, SESSION_CAP } from '../public/engine.js'; import { LIB, R, W, weekly, now } from './helpers.mjs';
const UA = [['Bench Press (Barbell)', 4], ['Lat Pulldown (Cable)', 4], ['Rear Delt Reverse Fly (Machine)', 1]], UB = [['Chest Press (Machine)', 4], ['Seated Cable Row - V Grip (Cable)', 4], ['Bicep Curl (Dumbbell)', 3]];
const LOW = [['Squat (Barbell)', 3], ['Lying Leg Curl (Machine)', 2]], PUSH = [['Bench Press (Barbell)', 4], ['Triceps Pushdown', 3]], PULL = [['Seated Cable Row - V Grip (Cable)', 4], ['Bicep Curl (Dumbbell)', 3]];
const add = (muscle, n = 6) => ({ kind: 'add', muscle, add: n }), legs = ['glutes', 'hamstrings', 'quads'];
const upper = [...weekly([1], UA, { r: 'Upper A' }), ...weekly([4], UB, { r: 'Upper B' })], saved = [R('Upper A', UA), R('Upper B', UB)];
const go = (workouts, routines, picked) => { const measured = audit({ workouts, templates: LIB, now }).measure; return { measured, p: plan({ picked, routines, templates: LIB, workouts, measured }) }; };
const where = (p, m) => p.routines.filter(x => x.changes.some(c => c.muscle === m)).map(x => x.r.id);
const say = p => leftovers(p.unplaced).join(' ');

test('only upper days: leg work is left out and explained, upper work still goes in', () => {
  const { p, measured } = go(upper, saved, [...legs.map(m => add(m)), add('rear_delts')]);
  for (const m of legs) { assert.deepEqual(where(p, m), []); assert.equal(p.after[m], measured.muscles[m].perWeek); }
  assert.deepEqual(where(p, 'rear_delts'), ['Upper A', 'Upper B']);
  assert.match(say(p), /None of the routines you've been running have much leg work.*A leg day would be a better spot/);
});
test('an upper/lower lifter gets leg work on the leg day only', () => {
  const { p } = go([...upper, ...weekly([2], LOW, { r: 'Lower' })], [...saved, R('Lower', LOW)], [add('glutes', 3), add('rear_delts')]);
  assert.deepEqual(where(p, 'glutes'), ['Lower']); assert.ok(!where(p, 'rear_delts').includes('Lower'));
});
test('a saved leg day they stopped running is pointed out, not copied', () => {
  const { p } = go(upper, [...saved, R('Lower', LOW)], [add('hamstrings')]);
  assert.equal(p.routines.length, 0); assert.match(say(p), /Your routine Lower already trains your hamstrings, but we don't see it/);
});
test('push, pull, legs: rear delts and lats go on pull day, not push day', () => {
  const ws = [...weekly([1], PUSH, { r: 'Push' }), ...weekly([3], PULL, { r: 'Pull' }), ...weekly([5], LOW, { r: 'Legs' })], { p } = go(ws, [R('Push', PUSH), R('Pull', PULL), R('Legs', LOW)], [add('rear_delts'), add('side_delts', 3)]);
  assert.deepEqual(where(p, 'rear_delts'), ['Pull']); assert.deepEqual(where(p, 'side_delts'), ['Push']);
});
test('one full body routine can take leg work, and a lift already in a routine always fits', () => {
  const full = [...UA, ...LOW]; assert.deepEqual(where(go(weekly([1, 4], full, { r: 'Full' }), [R('Full', full)], [add('glutes')]).p, 'glutes'), ['Full']);
  const odd = [...UA, ...UB, ['Standing Calf Raise (Machine)', 1]]; assert.deepEqual(where(go(weekly([1, 4], odd, { r: 'Odd' }), [R('Odd', odd)], [add('calves')]).p, 'calves'), ['Odd']);
});
test('no workout gets more than the cap, and what didn\'t fit is said', () => {
  const { p } = go(weekly([1], LOW, { r: 'Lower' }), [R('Lower', LOW)], [...legs, 'calves'].map(m => add(m)));
  for (const x of p.routines) { assert.ok(x.changes.reduce((s, c) => s + c.sets, 0) <= ADD_CAP); for (const c of x.changes) assert.ok(c.sets <= LIFT_CAP); }
  assert.match(say(p), /Not everything fit.*our call, not from a study/);
  for (const m of [...legs, 'calves']) { const got = p.routines.flatMap(x => x.changes).filter(c => c.muscle === m).reduce((s, c) => s + c.sets, 0), left = p.unplaced.find(u => u.muscle === m)?.add ?? 0; assert.ok(got + left >= 5, `${m}: ${got} + ${left}`); }
});
test('adding never takes a muscle past the per session line', () => {
  const big = [['Chest Fly (Machine)', 9]], { p } = go(weekly([1], big, { r: 'Chest' }), [R('Chest', big)], [add('chest')]);
  const n = routineCopy(p.routines[0]).routine.exercises.reduce((s, e) => s + e.sets.length * (credit(LIB.find(t => t.id === e.exercise_template_id)).chest ?? 0), 0); assert.ok(n <= SESSION_CAP, String(n));
});
test('a routine that was deleted and rebuilt still matches by name', () => {
  const ws = [0, 7, 14, 21].map(w => ({ ...W(w + 1, LOW, { r: 'old-id' }), title: 'Lower' })), { p } = go(ws, [{ ...R('new-id', LOW), title: 'Lower' }], [add('glutes', 3)]);
  assert.deepEqual(where(p, 'glutes'), ['new-id']);
});
test('no saved routines still gives a to do', () => assert.match(say(go(upper, [], [add('glutes')]).p), /couldn't match this to a saved routine.*Hip Thrust/));
