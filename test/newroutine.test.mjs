// Turning days logged by hand into one new routine.
import test from 'node:test'; import assert from 'node:assert/strict';
import { audit, plan, routineCopy } from '../public/engine.js'; import { T, LIB, W, S, now } from './helpers.mjs';
const EXT = 'Leg Extension (Machine)', SEAT = 'Seated Leg Curl (Machine)', LIE = 'Lying Leg Curl (Machine)', LIE2 = 'Lying Leg Curl (Cable)', SQ = 'Squat (Barbell)', CALF = 'Standing Calf Raise (Machine)', lib = [...LIB, T('Running', 'cardio')];
const make = (logs, picked = [{ kind: 'add', muscle: 'glutes', add: 4 }], routines = []) => {
  const workouts = logs.map(([d, ex]) => ({ ...W(d, ex), title: `Legs ${d}`, routine_id: null })), frozen = JSON.stringify([workouts, routines]), measured = audit({ workouts, templates: lib, now }).measure;
  const p = plan({ picked, routines, templates: lib, workouts, measured }), day = p.days.find(x => x.kind === 'legs'), out = day && routineCopy(day).routine; assert.equal(JSON.stringify([workouts, routines]), frozen, 'nothing they logged or saved changes'); return { day, out, ids: day?.r.exercises.map(e => e.exercise_template_id) };
};
test('it uses the lifts done on the most days, as many as they usually do, in their usual order', () => {
  const { ids, out } = make([[1, [[CALF, 3], [EXT, 2], [SEAT, 2]]], [5, [[CALF, 3], [EXT, 2], [SEAT, 2]]], [9, [[CALF, 3], [EXT, 2], ['Seated Calf Raise', 2]]], [13, [[CALF, 3], [SEAT, 2], ['Romanian Deadlift (Barbell)', 1]]]]);
  assert.deepEqual(ids, [CALF, EXT, SEAT]); assert.equal(out.title, 'Leg day (audit)'); assert.equal(out.folder_id, null);
  assert.deepEqual(out.exercises.map(e => e.exercise_template_id), [CALF, EXT, SEAT, 'Hip Thrust (Barbell)']);
});
test('sets, reps and weights come from the last time, without warmups or RPE', () => {
  const { out } = make([[1, [[EXT, 3, { weight_kg: 80, reps: 7, rpe: 9 }], [SEAT, 2]]], [8, [[EXT, 5, { weight_kg: 60 }], [SEAT, 2]]]]), e = out.exercises.find(x => x.exercise_template_id === EXT);
  assert.equal(e.sets.length, 3); assert.ok(e.sets.every(s => s.weight_kg === 80 && s.reps === 7 && !('rpe' in s) && !('index' in s)));
});
test('near copies they rotate between only go in once, pairs they do together both stay', () => {
  assert.deepEqual(make([[1, [[LIE, 3], [EXT, 3]]], [5, [[LIE2, 3], [EXT, 3]]], [9, [[LIE, 3], [EXT, 3]]]]).ids, [LIE, EXT]);
  assert.deepEqual(make([[1, [[LIE, 3], [LIE2, 3]]], [5, [[LIE, 3], [LIE2, 3]]]]).ids, [LIE, LIE2]);
});
test('cardio stays out, and a lift logged twice in one workout is one entry', () => {
  const { ids, day } = make([[1, [['Running', 1], [EXT, 2], [SEAT, 2], [EXT, 1]]], [6, [['Running', 1], [EXT, 2], [SEAT, 2]]]]); assert.deepEqual(ids.sort(), [EXT, SEAT].sort()); assert.equal(day.r.exercises.find(e => e.exercise_template_id === EXT).sets.length, 3);
});
test('added sets go onto a lift that is already in it', () => {
  const { out } = make([[1, [[SQ, 1], [EXT, 3]]], [8, [[SQ, 1], [EXT, 3]]], [15, [[SQ, 1], [EXT, 3]]], [22, [[SQ, 1], [EXT, 3]]], [36, [[SQ, 1], [EXT, 3]]]], [{ kind: 'add', muscle: 'glutes', add: 3 }]);
  assert.deepEqual(out.exercises.map(e => [e.exercise_template_id, e.sets.length]), [[SQ, 4], [EXT, 3]]);
});
