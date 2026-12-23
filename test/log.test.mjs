// The workout view has to add up to the same numbers as the chart.
import test from 'node:test'; import assert from 'node:assert/strict';
import { measure, MUSCLES } from '../public/engine.js';
import { sessions, behind, setText, calendar } from '../public/log.js';
import * as demo from '../public/demo.js';
import { LIB, T, W, weekly, now, S } from './helpers.mjs';

const same = (workouts, templates, at = now) => {
  const m = measure({ workouts, templates, now: at }), days = sessions({ workouts, templates, measured: m });
  assert.equal(days.length, m.workouts); assert.equal(days.reduce((s, d) => s + d.sets, 0), m.sets);
  for (const { id } of MUSCLES) {
    const b = behind(days, id, m.weeks);
    assert.ok(Math.abs(b.perWeek - m.muscles[id].perWeek) < 1e-9, `${id}: ${b.perWeek} vs ${m.muscles[id].perWeek}`);
    assert.ok(Math.abs(b.direct / m.weeks - m.muscles[id].direct) < 1e-9, id);
    for (const e of b.exercises) assert.equal(e.days.reduce((s, d) => s + d.sets, 0), e.sets);
  }
  return { m, days };
};
test('the workouts behind every muscle add up to its number', () => {
  same(demo.workouts(now), demo.templates);
  same(weekly([1, 4], [['Bench Press (Barbell)', 4], ['Pull Up', 3], ['Shoulder Press (Dumbbell)', 2]]), LIB);
  same([W(1, [['Squat (Barbell)', 3]]), W(9, [['Squat (Barbell)', 5]])], LIB);
  same(weekly([60, 62], [['Squat (Barbell)', 3]]), LIB); // back from a break
});
test('the same lift twice in one workout is one day, warmups are left out', () => {
  const w = W(1, [['Bench Press (Barbell)', 3], ['Bench Press (Barbell)', 2]]); w.exercises[0].sets.unshift({ type: 'warmup', weight_kg: 20, reps: 10 });
  const { m, days } = same([w], LIB), [e] = behind(days, 'chest', m.weeks).exercises;
  assert.equal(e.sets, 5); assert.equal(e.days.length, 1);
});
test('cardio and unknown exercises are shown but not counted', () => {
  const lib = [...LIB, T('Treadmill', 'cardio')], run = { id: 'r', title: 'Run', start_time: new Date(now - 864e5).toISOString(), exercises: [{ title: 'Treadmill', exercise_template_id: 'Treadmill', sets: [{ type: 'normal', duration_seconds: 600 }] }, { title: 'Mystery', exercise_template_id: 'zzz', sets: S(3) }] };
  const { days } = same([run, W(2, [['Squat (Barbell)', 3]])], lib), d = days.at(-1);
  assert.deepEqual(d.items.map(x => x.counted), [false, false]); assert.equal(d.sets, 0);
});
test('messy or empty logs do not crash', () => {
  assert.deepEqual(sessions({ workouts: [], templates: [], measured: measure({ workouts: [], templates: [], now }) }), []); assert.deepEqual(calendar([]), []);
  same([null, { start_time: 'nope' }, { start_time: new Date(now - 864e5).toISOString() }, W(2, [['Squat (Barbell)', 1]])], LIB);
});
test('sets read the way they were logged', () => {
  const s = (weight_kg, reps, o) => ({ weight_kg, reps, ...o });
  assert.equal(setText([s(84, 6), s(84, 5), s(80, 8)]), '84 kg × 6, 5; 80 kg × 8'); assert.equal(setText([s(100, 5)], 'lb'), '220.5 lb × 5');
  assert.equal(setText([s(0, 8), s(null, 7)]), '8, 7 reps'); assert.equal(setText([s(null, null, { duration_seconds: 60 })]), '60 sec');
});
test('the calendar runs Monday to Sunday and holds every workout once', () => {
  const { days } = same(demo.workouts(now), demo.templates), cal = calendar(days);
  assert.ok(cal.length >= 4 && cal.length <= 5); assert.ok(cal.every(w => w.length === 7 && w[0].date.getDay() === 1));
  assert.equal(cal.flat().reduce((s, c) => s + c.workouts.length, 0), days.length);
});
