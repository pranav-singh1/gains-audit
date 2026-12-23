// Strength trends (plan section 9).
import test from 'node:test'; import assert from 'node:assert/strict';
import { progress, trendOf, e1rm } from '../public/progress.js'; import { audit } from '../public/engine.js'; import { T, LIB, W, now, D } from './helpers.mjs';
const BB = 'Bench Press (Barbell)', series = (kgs, id = BB, reps = 8, gap = 7) => kgs.map((kg, i) => W((kgs.length - 1 - i) * gap + 1, [[id, 3, { weight_kg: kg, reps }]]));
const lift = (ws, templates = LIB) => progress({ workouts: ws, templates, end: now }).lifts[0];
test('estimate: one rep is itself, more reps means stronger', () => { assert.equal(e1rm(100, 1), 100); assert.equal(e1rm(90, 10), 120); assert.ok(e1rm(80, 8) > e1rm(80, 6)); });
test('steady gains are up, steady losses are down, same weight is flat', () => {
  assert.equal(lift(series([80, 82, 84, 86, 88])).trend, 'up'); assert.equal(lift(series([88, 86, 84, 82, 80])).trend, 'down'); assert.equal(lift(series([80, 80, 80, 80, 80])).trend, 'flat');
  assert.ok(Math.abs(lift(series([80, 82, 84, 86, 88])).change - 0.1) < 1e-9);
});
test('bouncy numbers are unclear, even when the last one is the best', () => { assert.equal(lift(series([80, 92, 76, 90, 78, 93])).trend, 'unclear'); assert.equal(lift(series([80, 70, 95, 72, 96])).trend, 'unclear'); });
test('needs 4 sessions over at least 2 weeks', () => { assert.equal(lift(series([80, 84, 88])), undefined); assert.equal(lift(series([80, 82, 84, 86], BB, 8, 2)), undefined); assert.ok(lift(series([80, 82, 84, 86]))); });
test('sets over 12 reps, warmups and empty weights are ignored', () => {
  assert.equal(lift(series([80, 82, 84, 86, 88], BB, 13)), undefined); assert.equal(lift(series([null, null, null, null, null])), undefined);
  const ws = series([80, 80, 80, 80, 80]); ws.forEach((w, i) => w.exercises[0].sets.push({ type: 'warmup', weight_kg: 100 + 20 * i, reps: 5 })); assert.equal(lift(ws).trend, 'flat');
});
test('assisted, bodyweight and custom lifts are left out', () => {
  for (const t of [T('Pull Up (Assisted)', 'lats'), T('Chest Dip (Weighted)', 'chest'), T('Pull Up', 'lats'), T('My Press', 'chest', [], { is_custom: true }), T('Lat Pulldown (Cable)', 'lats', [], { type: 'bodyweight_assisted' })]) assert.equal(lift(series([80, 82, 84, 86, 88], t.id), [t]), undefined, t.title);
});
test('a long break starts the line over', () => { const old = [40, 45, 50].map((kg, i) => W(50 - i * 5, [[BB, 3, { weight_kg: kg }]])); assert.equal(lift([...old, W(1, [[BB, 3, { weight_kg: 80 }]])]), undefined); });
test('a muscle going up ranks lower and says why, and never claims muscle growth', () => {
  // Everything else is covered except calves (zero) and lats (3 sets), so both show up in the list.
  const rest = [['Chest Fly (Machine)', 6], ['Lateral Raise (Dumbbell)', 6], ['Rear Delt Reverse Fly (Machine)', 6], ['Seated Cable Row - V Grip (Cable)', 5], ['Bicep Curl (Dumbbell)', 6], ['Triceps Pushdown', 6], ['Leg Extension (Machine)', 6], ['Seated Leg Curl (Machine)', 6], ['Hip Thrust (Barbell)', 6], ['Standing Calf Raise (Machine)', 3]];
  const mk = kgs => audit({ workouts: kgs.map((kg, i) => W((4 - i) * 7 + 1, [['Pull Up', 1], ['Seated Calf Raise', 0], ...rest.filter(r => r[0] !== 'Seated Cable Row - V Grip (Cable)'), ['Lat Pulldown (Cable)', 1, { weight_kg: kg }]])), templates: LIB, now });
  const up = mk([60, 62, 64, 66, 68]), noisy = mk([60, 75, 58, 74, 59]), rank = a => a.fix.map(f => f.id).indexOf('low-lats');
  assert.equal(up.progress.muscles.lats, 'up'); assert.equal(noisy.progress.muscles.lats, 'unclear'); assert.ok(rank(noisy) >= 0 && rank(up) > rank(noisy), `${rank(up)} after ${rank(noisy)}`);
  const u = up.fix[rank(up)], n = noisy.fix[rank(noisy)]; assert.match(u.why, /going up/); assert.equal(u.payoff, 'Medium'); assert.doesNotMatch(n.why, /going up/); assert.equal(n.payoff, 'Big'); assert.doesNotMatch(u.why, /muscle is growing|grew/);
});
test('one falling lift is enough to not call the muscle up', () => {
  const ws = [...series([80, 82, 84, 86, 88]), ...series([60, 57, 54, 51, 48], 'Chest Fly (Machine)')]; assert.equal(progress({ workouts: ws, templates: LIB, end: now }).muscles.chest, 'unclear');
});
test('trendOf survives empty and repeated times', () => { assert.equal(trendOf([]).trend, 'none'); assert.equal(trendOf(Array(6).fill({ t: now, v: 5 })).trend, 'none'); assert.equal(trendOf([0, 1, 2, 3].map(i => ({ t: now + i * 9 * D, v: 100 }))).trend, 'flat'); });
test('one sudden change on a machine or cable is not called weaker or stronger', () => {
  for (const id of ['Leg Extension (Machine)', 'Lat Pulldown (Cable)', 'Incline Bench Press (Smith Machine)', 'Triceps Pushdown']) for (const kgs of [[100, 100, 100, 75, 75, 75], [75, 75, 75, 100, 100, 100], [100, 101, 100, 76, 75, 76]]) {
    const l = lift(series(kgs, id)); assert.equal(l.trend, 'unclear', `${id} ${kgs}`); assert.ok(l.jump && l.vary);
  }
  const p = progress({ workouts: series([75, 75, 75, 100, 100, 100], 'Lat Pulldown (Cable)'), templates: LIB, end: now }); assert.equal(p.muscles.lats, 'unclear');
});
test('the same change on a barbell still counts, and so do steady changes on a machine', () => {
  const b = lift(series([100, 100, 100, 75, 75, 75])); assert.equal(b.trend, 'down'); assert.ok(!b.jump && !b.vary);
  assert.equal(lift(series([60, 62, 64, 66, 68], 'Leg Extension (Machine)')).trend, 'up'); assert.equal(lift(series([68, 66, 64, 62, 60], 'Leg Extension (Machine)')).trend, 'down');
  assert.equal(lift(series([50, 53, 56, 70, 74, 78], 'Leg Extension (Machine)')).trend, 'up'); // still climbing on both sides of the jump
});
test('a muscle that only went up on machines says so, one backed by free weights doesn\'t', () => {
  // Everything else gets enough sets, so the muscle in question always makes the list.
  const rest = ['Lateral Raise (Dumbbell)', 'Rear Delt Reverse Fly (Machine)', 'Bicep Curl (Dumbbell)', 'Triceps Pushdown', 'Leg Extension (Machine)', 'Seated Leg Curl (Machine)', 'Hip Thrust (Barbell)', 'Standing Calf Raise (Machine)'].map(t => [t, 6]);
  const why = id => audit({ workouts: [60, 62, 64, 66, 68].map((kg, i) => W((4 - i) * 7 + 1, [...rest, [id, 1, { weight_kg: kg }]])), templates: LIB, now }).fix.find(f => f.id === (id === BB ? 'low-chest' : 'low-lats')).why;
  assert.match(why('Lat Pulldown (Cable)'), /same machines/); assert.doesNotMatch(why(BB), /machines/); assert.match(why(BB), /going up/);
});
