// Overlap, swaps, gaps, effort and food (plan sections 2 to 5).
import test from 'node:test'; import assert from 'node:assert/strict';
import { audit, plan, routineCopy, LINES } from '../public/engine.js'; import { guide, protein, FOOD } from '../public/nutrition.js'; import { EVIDENCE } from '../public/evidence.js';
import { T, LIB, W, S, R, weekly, now } from './helpers.mjs';
const run = (workouts, o = {}) => audit({ workouts, templates: LIB, now, ...o });
const BB = 'Bench Press (Barbell)', DB = 'Bench Press (Dumbbell)';

test('overlap: one shared session is a one-off, two is a habit', () => {
  const pair = [[BB, 3], [DB, 3]], solo = [2, 9, 16, 30].map(d => W(d, [[BB, 3]]));
  assert.equal(run([W(1, pair), ...solo]).overlap.length, 0); assert.equal(run([W(1, pair), W(8, pair), ...solo]).overlap.length, 1);
});
test('overlap: drops the lift with fewer sets, and the later one on a tie', () => {
  assert.equal(run(weekly([1], [[BB, 2], [DB, 4]])).overlap[0].swap.from, BB);
  assert.equal(run(weekly([1], [[BB, 3], [DB, 3]])).overlap[0].swap.from, DB); assert.equal(run(weekly([1], [[DB, 3], [BB, 3]])).overlap[0].swap.from, BB);
});
test('overlap: swaps stay in the library and lean toward equipment they use', () => {
  const to = extra => run(weekly([1], [[BB, 3], ['Chest Press (Machine)', 3], ...extra])).overlap[0].swap.to;
  assert.equal(to([['Shoulder Press (Dumbbell)', 6]]), 'Incline Bench Press (Dumbbell)'); assert.equal(to([['Squat (Barbell)', 6]]), 'Incline Bench Press (Barbell)');
  const a = audit({ workouts: weekly([1], [[BB, 3], [DB, 3]]), templates: LIB.filter(t => !/Incline/.test(t.title)), now });
  assert.equal(a.overlap.length, 0); assert.ok(a.relax.some(x => x.id.startsWith('overlap')));
});
test('overlap: custom or unlisted chest work means we can\'t say incline is missing', () => {
  const mine = T('My secret press', 'chest', [], { is_custom: true }), ws = weekly([1], [[BB, 3], [DB, 3], [mine.id, 3]]);
  assert.equal(audit({ workouts: ws, templates: [...LIB, mine], now }).overlap.length, 0); assert.equal(audit({ workouts: ws, templates: LIB, now }).overlap.length, 0);
});
test('overlap and tips never offer the same swap twice', () => {
  for (const [x, y, id, to] of [['Triceps Pushdown', 'Triceps Rope Pushdown', 'swap-tri', 'Overhead Triceps Extension (Cable)'], ['Lying Leg Curl (Machine)', 'Lying Leg Curl (Cable)', 'swap-ham', 'Seated Leg Curl (Machine)'], ['Seated Calf Raise', 'Seated Calf Raise (Machine)', 'swap-calf', 'Standing Calf Raise (Machine)']]) {
    const two = run(weekly([1], [[x, 3], [y, 3]])), one = run(weekly([1], [[x, 6]]));
    assert.equal(two.overlap[0].swap.to, to); assert.ok(!two.tips.some(t => t.id === id)); assert.equal(one.overlap.length, 0); assert.ok(one.tips.some(t => t.id === id));
  }
});
test('gap: needs enough triceps sets first', () => {
  const tip = n => run(weekly([1], [[BB, n]])).tips.some(t => t.id === 'gap-triceps-long');
  assert.ok(!tip(4)); assert.ok(tip(9)); assert.ok(!run(weekly([1], [[BB, 9], ['Triceps Pushdown', 2]])).tips.some(t => t.id === 'gap-triceps-long'));
});

const PUSH = weekly([1], [[BB, 4], [DB, 3]], { r: 'Push' });
const swapIn = (routine, more = []) => { const a = run(PUSH), o = a.overlap[0]; return { o, p: plan({ picked: [o, ...more], routines: [routine], templates: LIB, workouts: PUSH, measured: a.measure }) }; };
test('swap: keeps superset, rest, warmups, set count and other lifts, clears weight and old notes', () => {
  const r = R('Push', [[BB, 4], [DB, 3]]); Object.assign(r.exercises[1], { supersets_id: 2, rest_seconds: 75, notes: 'elbows in', sets: [{ type: 'warmup', weight_kg: 10, reps: 12 }, ...S(3)] }); r.exercises[0].notes = 'keep me';
  const { o, p } = swapIn(r), [b, i] = routineCopy(p.routines[0]).routine.exercises;
  assert.equal(b.exercise_template_id, BB); assert.equal(b.notes, 'keep me'); assert.equal(b.sets[0].weight_kg, 60);
  assert.deepEqual([i.exercise_template_id, i.superset_id, i.rest_seconds, i.sets.length, 'notes' in i], [o.swap.to, 2, 75, 4, false]); assert.ok(i.sets.every(s => s.weight_kg === null)); assert.equal(i.sets[0].type, 'warmup');
});
test('swap: volume moves with the exercise', () => { const { p } = swapIn(R('Push', [[BB, 4], [DB, 3]])); assert.equal(p.after.chest, 7); assert.equal(p.after.triceps, 3.5); });
test('swap + add on the same exercise: sets go to a lift that is staying', () => {
  // DB is their most used chest lift overall, but it is the one being swapped out of this routine.
  const ws = [...weekly([1], [[DB, 2], [BB, 3]], { r: 'Push' }), ...weekly([3], [[DB, 4]], { r: 'Other' })], a = run(ws), o = a.overlap[0]; assert.equal(o.swap.from, DB);
  const p = plan({ picked: [o, { kind: 'add', muscle: 'chest', add: 3 }], routines: [R('Push', [[DB, 2], [BB, 3]])], templates: LIB, workouts: ws, measured: a.measure }), ex = routineCopy(p.routines[0]).routine.exercises;
  assert.deepEqual(ex.map(e => [e.exercise_template_id, e.sets.length]), [[o.swap.to, 2], [BB, 6]]);
  // Even if an add still names the old lift, it lands on the new one instead of bringing the old one back.
  const T1 = LIB.find(t => t.id === DB), T2 = LIB.find(t => t.id === o.swap.to), out = routineCopy({ r: R('Push', [[DB, 2]]), changes: [{ type: 'add', template: T1, sets: 2 }, { type: 'swap', from: T1, template: T2, sets: 2 }] }).routine.exercises;
  assert.deepEqual(out.map(e => [e.exercise_template_id, e.sets.length]), [[T2.id, 4]]); assert.ok(out[0].sets.every(s => s.weight_kg === null));
});
test('swap: with no matching saved routine it goes on the days they log by hand', () => { const { p, o } = swapIn(R('Other', [[BB, 4]])); assert.equal(p.routines.length, 0); assert.deepEqual(p.days.map(x => x.r.id), ['hand-push']); assert.equal(p.days[0].changes[0].from.id, o.swap.from); assert.equal(p.after.chest, 7); });
test('swap: nowhere to put it is reported, not hidden', () => {
  const a = run(PUSH), o = { ...a.overlap[0], exercises: ['x', a.overlap[0].swap.from] }, p = plan({ picked: [o], routines: [], templates: LIB, workouts: PUSH, measured: a.measure }); assert.equal(p.days.length, 0); assert.equal(p.unplaced[0].kind, 'swap'); assert.equal(p.unplaced[0].from, DB);
});

const rpe = (r, days, n = 4, ex = BB) => run(weekly(days, [[ex, n]], { set: { rpe: r } }));
test('effort: only easy lands in fix, low volume is never told to ease off', () => {
  assert.ok(rpe(5, [1]).fix.some(f => f.id === 'effort')); for (const r of [7, 8, 9, 10]) assert.ok(!rpe(r, [1]).fix.some(f => f.id === 'effort'));
  const small = rpe(10, [1, 3, 5], 1); assert.equal(small.effort.zone, 'good'); assert.equal(small.effort.evidence, 'onesets'); assert.ok(!small.tips.some(t => t.id === 'ease-off'));
  assert.equal(rpe(10, [1, 4], 10).effort.zone, 'grinding', '20 sets a week, all to failure');
});
test('effort: under 30% rated, or nonsense ratings, stays unknown', () => {
  const some = n => run(weekly([1], [[BB, n, { rpe: 6 }], ['Chest Fly (Machine)', 10 - n]])).effort.zone;
  assert.equal(some(2), 'unknown'); { const a = run(weekly([1], [[BB, 1, { rpe: 9 }], ['Chest Fly (Machine)', 9]])); assert.ok(![...a.fix, ...a.tips, ...a.relax].some(x => ['effort', 'ease-off', 'fail'].includes(x.id)), 'says nothing about effort'); } assert.equal(some(4), 'easy'); for (const bad of ['9', 0, 47, NaN]) assert.equal(rpe(bad, [1]).effort.zone, 'unknown');
});
test('fix is capped at 5 with the biggest payoff first', () => {
  const a = run(weekly([1], [[BB, 1]])); assert.equal(a.fix.length, 5); assert.ok(a.more > 0); assert.deepEqual(a.fix.map(f => f.rank), a.fix.map(f => f.rank).sort((x, y) => y - x));
});
test('one job per muscle: 20 sets in one day says split, not split and trim', () => {
  const f = run(weekly([1], [['Chest Fly (Machine)', 20]])).fix.filter(x => x.muscle === 'chest'); assert.deepEqual(f.map(x => x.kind), ['split']);
});
test('more days are only suggested past about 11 sets in a session', () => { const k = n => run(weekly([1], [['Chest Fly (Machine)', n]])).fix.some(f => f.kind === 'split'); assert.ok(!k(11)); assert.ok(k(12)); });

test('food: every goal has text, a real source and the right confidence', () => {
  for (const g of Object.keys(FOOD)) { const x = guide(g); assert.ok(EVIDENCE[x.evidence]); assert.doesNotMatch(x.text, /\d|kcal|calorie/i); }
  assert.equal(guide('gain').sure, 'Weak'); assert.equal(guide('lose').sure, 'Decent'); assert.deepEqual(guide('nope'), guide('maintain')); assert.deepEqual(protein(70), { low: 112, high: 154 });
});
