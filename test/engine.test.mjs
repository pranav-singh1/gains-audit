import test from 'node:test'; import assert from 'node:assert/strict';
import { credit, measure, audit, plan, routineCopy, tierOf } from '../public/engine.js';
import * as demo from '../public/demo.js'; import { EVIDENCE } from '../public/evidence.js';
const now = Date.parse('2026-12-22T20:00:00Z'), D = 864e5;
const T = (title, p, s = []) => ({ id: title, title, primary_muscle_group: p, secondary_muscle_groups: s });
const W = (days, ex, extra = {}) => ({ id: 'w' + days, title: 'W', start_time: new Date(now - days * D).toISOString(), exercises: ex.map(([id, sets]) => ({ title: id, exercise_template_id: id, sets })), ...extra });
const S = (n, o = {}) => Array.from({ length: n }, () => ({ type: 'normal', reps: 10, ...o }));

test('credit: direct 1, indirect half, delts split by name', () => {
  assert.deepEqual(credit(T('Bench Press', 'chest', ['triceps', 'shoulders'])), { chest: 1, triceps: .5, front_delts: .5 });
  assert.deepEqual(credit(T('Lateral Raise (Cable)', 'shoulders')), { side_delts: 1 });
  assert.deepEqual(credit(T('Face Pull', 'shoulders', ['upper_back'])), { rear_delts: 1, upper_back: .5 });
  assert.deepEqual(credit(T('Shoulder Press', 'shoulders', ['triceps'])), { front_delts: 1, side_delts: .5, triceps: .5 });
  assert.deepEqual(credit(T('Row', 'upper_back', ['shoulders'])), { upper_back: 1, rear_delts: .5 });
  assert.deepEqual(credit(T('Treadmill', 'cardio')), {});
});
test('hand-checked weekly math: warmups and empty sets ignored, averaged over 4 weeks', () => {
  const t = [T('Bench', 'chest', ['triceps'])];
  const ws = [0.5, 7.5, 14.5, 21.5, 40].map(d => W(d, [['Bench', [{ type: 'warmup', reps: 10 }, ...S(6), { type: 'normal', reps: 0 }]]]));
  const m = measure({ workouts: ws, templates: t, now });
  assert.equal(m.weeks, 4); assert.equal(m.workouts, 4); assert.equal(m.muscles.chest.perWeek, 6); assert.equal(m.muscles.triceps.perWeek, 3); assert.equal(m.muscles.chest.sessions, 1); assert.equal(m.muscles.chest.avgSession, 6);
});
test('new lifter is averaged over the time they have trained, not 4 weeks', () => {
  const m = measure({ workouts: [W(1, [['B', S(5)]]), W(7, [['B', S(5)]])], templates: [T('B', 'chest')], now });
  assert.equal(m.weeks, 1); assert.equal(m.muscles.chest.perWeek, 10);
});
test('back from a break: audits the last weeks trained', () => {
  const m = measure({ workouts: [60, 63, 100].map(d => W(d, [['B', S(4)]])), templates: [T('B', 'chest')], now });
  assert.ok(m.stale); assert.equal(m.workouts, 2);
});
test('empty log and unknown exercises do not crash', () => {
  assert.ok(audit({ workouts: [], templates: [], now }).measure.empty);
  assert.deepEqual(measure({ workouts: [W(1, [['ghost', S(3)]])], templates: [], now }).unknown, ['ghost']);
});
test('tiers match the evidence lines', () => assert.deepEqual([0, 3.9, 4, 10, 11, 18, 19, 29, 30].map(tierOf), ['low', 'low', 'best', 'best', 'more', 'more', 'small', 'small', 'tiny']));
test('8 solid sets is never called a problem', () => {
  const a = audit({ workouts: [1, 8, 15, 22, 40].map(d => W(d, [['B', S(8)]])), templates: [T('B', 'chest')], now });
  assert.ok(!a.fix.some(f => f.muscle === 'chest'));
});
test('low effort is flagged only when RPE is logged', () => {
  const mk = rpe => audit({ workouts: [1, 8, 15, 22].map(d => W(d, [['B', S(5, { rpe })]])), templates: [T('B', 'chest')], now });
  assert.ok(mk(5).fix.some(f => f.id === 'effort')); assert.ok(!mk(8).fix.some(f => f.id === 'effort')); assert.ok(![...mk(null).fix, ...mk(null).relax].some(f => f.evidence === 'failure'));
});
test('too many sets in one session is flagged', () => assert.ok(audit({ workouts: [1, 8, 15, 22].map(d => W(d, [['B', S(14)]])), templates: [T('B', 'chest')], now }).fix.some(f => f.id === 'split-chest')));
test('demo: plan raises flagged muscles and copies are clean', () => {
  for (const goal of ['balanced', 'vtaper', 'arms', 'legs']) {
    const ws = demo.workouts(now), a = audit({ workouts: ws, templates: demo.templates, now, goal }), picked = a.fix.filter(f => f.kind === 'add');
    const p = plan({ picked, routines: demo.routines, templates: demo.templates, workouts: ws, measured: a.measure });
    assert.ok(picked.length); assert.equal(p.unplaced.length, 0);
    for (const f of picked) assert.ok(p.after[f.muscle] >= 4, `${goal} ${f.muscle} ${p.after[f.muscle]}`);
    for (const x of p.routines) {
      const before = JSON.stringify(x.r), b = routineCopy(x).routine;
      assert.equal(JSON.stringify(x.r), before); assert.match(b.title, /\(audit\)$/);
      assert.ok(b.exercises.length >= x.r.exercises.length);
      for (const e of b.exercises) { assert.ok(!('notes' in e) || e.notes); assert.ok(e.rest_seconds === null || Number.isInteger(e.rest_seconds)); for (const s of e.sets) { assert.ok(!('index' in s)); assert.ok(!('rpe' in s)); } }
    }
    for (const x of [...a.fix, ...a.tips, ...a.relax]) assert.ok(EVIDENCE[x.evidence], x.id);
  }
});
