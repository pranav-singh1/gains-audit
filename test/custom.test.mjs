// Lifts the app can't place, and the muscles people pick for them. Titles are made up.
import test from 'node:test'; import assert from 'node:assert/strict';
import { credit, unclear, withPicks, measure, audit, plan, pickExercise, LEAVE_OUT, MUSCLES } from '../public/engine.js';
import { sessions, behind } from '../public/log.js'; import * as demo from '../public/demo.js';
import { T, LIB, W, R, weekly, now } from './helpers.mjs';
const C = (title, p, s = []) => T(title, p, s, { is_custom: true });
const run = (workouts, templates, picks = {}) => { const t = withPicks({ workouts, templates, picks }); return { t, a: audit({ workouts, templates: t, now }), m: measure({ workouts, templates: t, now }) }; };

test('knows which lifts it cannot place, and why', () => {
  for (const [t, why] of [[undefined, 'missing'], [C('Thing', 'other'), 'muscle'], [C('Thing', 'full_body'), 'muscle'], [C('Thing', undefined), 'muscle'], [C('Thing', 'constructor'), 'muscle'], [C('Egyptian Raise', 'shoulders'), 'shoulder'], [C('Cable Curl', 'shoulders'), 'shoulder'],
    [C('My Lateral Raise', 'shoulders'), null], [C('Garage Press', 'shoulders'), null], [C('Rear Delt Thing', 'shoulders'), null], [C('Thing', 'chest'), null], [C('Hill Run', 'cardio'), null], [C('Neck Thing', 'neck'), null]]) assert.equal(unclear(t), why, t?.title + ' ' + t?.primary_muscle_group);
  for (const t of LIB) assert.equal(unclear(t), null, t.title);
});
test('unplaced lifts are listed with their sets instead of going missing', () => {
  const { m } = run(weekly([1], [['Odd', 3], ['Gone', 2], ['Bench Press (Barbell)', 3]]), [...LIB, C('Odd', 'other')]);
  assert.deepEqual(m.unplaced.map(u => [u.id, u.why, u.sets, u.pick]), [['Odd', 'muscle', 12, null], ['Gone', 'missing', 8, null]]);
});
test('a pick counts in full, in the total, the chart proof and the workout list', () => {
  const ws = weekly([1], [['Odd', 3], ['Gone', 2]]), { t, m } = run(ws, [...LIB, C('Odd', 'other', ['triceps'])], { Odd: 'side_delts', Gone: 'calves' });
  assert.equal(m.muscles.side_delts.perWeek, 3); assert.equal(m.muscles.triceps.perWeek, 1.5); assert.equal(m.muscles.calves.perWeek, 2); assert.deepEqual(m.unknown, []);
  const days = sessions({ workouts: ws, templates: t, measured: m });
  for (const x of MUSCLES) assert.ok(Math.abs(behind(days, x.id, m.weeks).perWeek - m.muscles[x.id].perWeek) < 1e-9, x.id);
  assert.deepEqual(m.unplaced.map(u => u.pick), ['side_delts', 'calves'], 'still listed, so it can be changed');
});
test('an unclear shoulder lift counts as front until someone says otherwise', () => {
  const t = C('Egyptian Raise', 'shoulders'), ws = weekly([1], [[t.id, 3]]);
  assert.equal(run(ws, [t]).m.muscles.front_delts.perWeek, 3);
  const { m } = run(ws, [t], { [t.id]: 'side_delts' }); assert.equal(m.muscles.side_delts.perWeek, 3); assert.equal(m.muscles.front_delts.perWeek, 0);
  assert.deepEqual(credit(withPicks({ workouts: ws, templates: [t], picks: { [t.id]: LEAVE_OUT } })[0]), {});
});
test('picks cannot change lifts we can place, and bad picks are ignored', () => {
  const ws = weekly([1], [['Bench Press (Barbell)', 3], ['Odd', 3]]), lib = [...LIB, C('Odd', 'other')], before = JSON.stringify(lib);
  const { m } = run(ws, lib, { 'Bench Press (Barbell)': 'calves', Odd: '<b>' }); assert.equal(m.muscles.chest.perWeek, 3); assert.equal(m.muscles.calves.perWeek, 0); assert.equal(m.unplaced[0].pick, null);
  for (const picks of [null, undefined, [], 'x', { constructor: 1 }]) assert.ok(run([null, { start_time: 'x' }, ...ws], [null, ...lib], picks).a);
  assert.equal(JSON.stringify(lib), before);
});
test('never says something is missing while a custom lift is unplaced or left out', () => {
  const ws = weekly([1], [['Bench Press (Barbell)', 3], ['Bench Press (Dumbbell)', 3], ['Odd', 3]]), lib = [...LIB, C('Odd', 'other')];
  for (const picks of [{}, { Odd: LEAVE_OUT }, { Odd: 'chest' }]) assert.equal(run(ws, lib, picks).a.overlap.length, 0, JSON.stringify(picks));
  assert.equal(run(ws, lib, { Odd: 'biceps' }).a.overlap.length, 1);
});
test('fixes admit the number could be higher, only where the unplaced lift could count', () => {
  const said = (lib, picks) => run(weekly([1], [['Bench Press (Barbell)', 5], ['Odd', 3]]), [...LIB, lib], picks).a.fix.filter(f => /couldn't place/.test(f.why)).map(f => f.muscle);
  assert.ok(said(C('Odd', 'other')).length > 2); assert.deepEqual(said(C('Odd', 'other'), { Odd: LEAVE_OUT }), []); assert.ok(said(C('Odd', 'shoulders')).every(m => /delts/.test(m)));
});
test('a lift Hevy sent no details for never goes into a routine', () => {
  const ws = weekly([1], [['Gone', 2], ['Squat (Barbell)', 3]], { r: 'Legs' }), { t, m } = run(ws, LIB, { Gone: 'calves' }), picked = [{ kind: 'add', muscle: 'calves', add: 4 }];
  assert.notEqual(pickExercise('calves', m, t).id, 'Gone');
  const p = plan({ picked, routines: [R('Legs', [['Gone', 2], ['Squat (Barbell)', 3]])], templates: t, workouts: ws, measured: m });
  assert.ok(p.routines.length); assert.ok(p.routines.flatMap(x => x.changes).every(c => c.template.id !== 'Gone'));
  const hand = plan({ picked, routines: [], templates: t, workouts: ws, measured: m });
  assert.ok(hand.days.length); assert.ok(!JSON.stringify(hand.days.map(x => [x.r, [...x.sets.keys()]])).includes('Gone'));
});
test('the sample lifter has one lift to place', () => {
  const ws = demo.workouts(now), { m } = run(ws, demo.templates), u = m.unplaced; assert.equal(u.length, 1); assert.equal(u[0].why, 'shoulder');
  assert.ok(run(ws, demo.templates, { [u[0].id]: 'side_delts' }).m.muscles.side_delts.perWeek > m.muscles.side_delts.perWeek + 2);
});
