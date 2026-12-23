// Same gym time mode (plan section 8).
import test from 'node:test'; import assert from 'node:assert/strict';
import { audit, plan, routineCopy } from '../public/engine.js'; import { LIB, R, weekly, now } from './helpers.mjs';
const FLY = 'Chest Fly (Machine)', BB = 'Bench Press (Barbell)', SQ = 'Squat (Barbell)';
const go = (exA, picked, o = {}) => {
  const ws = weekly([1, 4], exA, { r: 'Day' }), a = audit({ workouts: ws, templates: LIB, now }), routines = [R('Day', exA)], frozen = JSON.stringify(routines);
  const args = { picked, routines, templates: LIB, workouts: ws, measured: a.measure, ...o }, p = plan({ ...args, sameTime: true }), off = plan(args);
  assert.equal(JSON.stringify(routines), frozen, 'originals never change'); return { a, p, off, out: p.routines[0] && routineCopy(p.routines[0]).routine.exercises };
};
const calves = { kind: 'add', muscle: 'calves', add: 6 }, delts = { kind: 'add', muscle: 'side_delts', add: 6 }, count = ex => ex.reduce((s, e) => s + e.sets.length, 0);

test('added sets are traded one for one, so the session keeps its length', () => {
  const { p, off, out } = go([[FLY, 10], [SQ, 4]], [calves]);
  assert.deepEqual(p.traded, { added: 3, cut: 3 }); assert.equal(count(out), 14); assert.equal(p.after.chest, 14); assert.equal(p.after.calves, 6);
  assert.equal(off.after.chest, 20); assert.equal(off.traded.cut, 0); assert.equal(count(routineCopy(off.routines[0]).routine.exercises), 17);
});
test('nothing under 19 sets is ever cut', () => { const { p } = go([[FLY, 9], [SQ, 4]], [calves]); assert.equal(p.traded.cut, 0); assert.equal(p.after.chest, 18); });
test('a cut muscle never ends under 11, even with a lot to trade', () => {
  const many = ['calves', 'biceps', 'glutes', 'lats', 'side_delts', 'rear_delts'].map(muscle => ({ kind: 'add', muscle, add: 6 })), { p } = go([[FLY, 10], [SQ, 4]], many);
  assert.ok(p.after.chest >= 11 && p.after.chest <= 12, String(p.after.chest)); assert.ok(p.traded.cut < p.traded.added);
});
test('a press isn\'t cut when that would pull a helper muscle under 11', () => {
  const { a, p } = go([[BB, 10], [SQ, 4]], [calves]); assert.equal(a.measure.muscles.triceps.perWeek, 10); assert.equal(p.traded.cut, 0); assert.equal(p.after.triceps, 10);
});
test('focus muscles are left alone, lifts keep at least one set, warmups stay', () => {
  assert.equal(go([['Leg Extension (Machine)', 10]], [calves], { goal: 'legs' }).p.traded.cut, 0);
  const { p } = go([[FLY, 1], ['Bench Press (Dumbbell)', 9], ['Triceps Pushdown', 7]], [delts]); assert.ok(!p.routines[0].changes.some(c => c.type === 'cut' && c.template.id === FLY));
  const r = R('Day', [[FLY, 4]]); r.exercises[0].sets.unshift({ type: 'warmup', reps: 10, weight_kg: 20 });
  const out = routineCopy({ r, changes: [{ type: 'cut', template: LIB.find(t => t.id === FLY), sets: 2 }] }).routine.exercises[0].sets; assert.deepEqual(out.map(s => s.type), ['warmup', 'normal', 'normal']);
});
test('a lift that is being swapped in, out or added to is not cut', () => {
  const ex = [[BB, 5], ['Bench Press (Dumbbell)', 4], [FLY, 2], ['Triceps Pushdown', 7]], ws = weekly([1, 4], ex, { r: 'Day' }), a = audit({ workouts: ws, templates: LIB, now }), o = a.overlap.find(x => x.muscle === 'chest'); assert.ok(o);
  const p = plan({ picked: [o, delts], routines: [R('Day', ex)], templates: LIB, workouts: ws, measured: a.measure, sameTime: true }), cut = p.routines[0].changes.filter(c => c.type === 'cut').map(c => c.template.id);
  assert.ok(cut.length); assert.ok(!cut.includes(o.swap.from) && !cut.includes(o.swap.to)); assert.ok(p.after.chest >= 11);
});
