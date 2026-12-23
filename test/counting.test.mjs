import test from 'node:test'; import assert from 'node:assert/strict';
import { credit, measure, audit } from '../public/engine.js'; import { movement } from '../public/movements.js';
const now = Date.parse('2026-12-22T20:00:00Z'), D = 864e5;
const T = (title, p, s = []) => ({ id: title, title, primary_muscle_group: p, secondary_muscle_groups: s, is_custom: false });
const S = n => Array.from({ length: n }, () => ({ type: 'normal', reps: 10, weight_kg: 60 })), W = (d, n = 4) => ({ id: 'w' + d, title: 'x', start_time: new Date(now - d * D).toISOString(), exercises: [{ exercise_template_id: 'Bench Press (Barbell)', title: 'x', sets: S(n) }] });
const run = days => measure({ workouts: days.map(d => W(d)), templates: [T('Bench Press (Barbell)', 'chest')], now });

test('delts land in the right place, and the set counter agrees with the movement table', () => {
  const want = { side_delts: ['Lateral Raise (Dumbbell)', 'Lat Raise (Cable)', 'Side Lateral Raise', 'Upright Row (Barbell)', 'Seated Lateral Raise (Machine)'],
    rear_delts: ['Rear Delt Reverse Fly (Machine)', 'Reverse Cable Fly', 'Rear Lateral Raise', 'Bent Over Lateral Raise (Dumbbell)', 'Butterfly Reverse (Machine)', 'Reverse Butterfly', 'Reverse Pec Deck', 'Band Pullaparts', 'Band Pull-Apart', 'Face Pull'],
    front_delts: ['Front Raise (Cable)', 'Arnold Press (Dumbbell)', 'Overhead Press (Barbell)'] };
  for (const [m, titles] of Object.entries(want)) for (const t of titles) { assert.equal(credit(T(t, 'shoulders'))[m], 1, t); assert.equal(movement(T(t, 'shoulders')).key.split(':')[0], m, t); }
  assert.deepEqual(credit(T('Butterfly (Pec Deck)', 'chest')), { chest: 1 }); assert.deepEqual(credit(T('Lat Pulldown (Cable)', 'lats')), { lats: 1 });
});
test('a break does not make someone look undertrained', () => {
  const steady = run([1, 3, 5, 8, 10, 12, 15, 17, 19, 22, 24, 26, 40]), back = run([1, 3, 5, 26, 29, 31]);
  assert.equal(steady.daysOff, 0); assert.equal(steady.weeks, 4); assert.equal(steady.muscles.chest.perWeek, 12);
  assert.equal(back.daysOff, 14); assert.equal(back.weeks, 2); assert.equal(back.muscles.chest.perWeek, 8);
});
test('training once a week, or every 10 days, is not a break', () => { for (const days of [[0.5, 7.5, 14.5, 21.5, 28.5], [2, 12, 22, 32]]) assert.equal(run(days).daysOff, 0); });
test('first week back after a month off is averaged over that week', () => {
  const m = run([1, 3, 5, 40, 42]); assert.ok(m.daysOff >= 14); assert.ok(m.weeks < 2 && m.weeks >= 1); assert.ok(m.muscles.chest.perWeek > 6);
  assert.ok(!audit({ workouts: [1, 3, 5, 40, 42].map(d => W(d)), templates: [T('Bench Press (Barbell)', 'chest')], now }).fix.some(f => f.muscle === 'chest'));
});
