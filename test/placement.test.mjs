// Where added sets go. Leg work belongs on days with leg work.
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';
import { audit, plan, routineCopy, leftovers, credit, ADD_CAP, LIFT_CAP, SESSION_CAP } from '../public/engine.js'; import { T, LIB, R, W, weekly, now } from './helpers.mjs'; import { EVIDENCE } from '../public/evidence.js';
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
  assert.match(say(p), /None of the days you've been training have much leg work.*A leg day would be a better spot/);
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
test('no saved routines: upper work lands on their upper days, leg work is explained', () => {
  const { p } = go(upper, [], [add('glutes'), add('rear_delts')]); assert.equal(p.routines.length, 0); assert.deepEqual(p.days.map(x => x.kind), ['upper']); assert.match(say(p), /much leg work.*Hip Thrust/);
});
test('nothing but cardio still gives a to do', () => {
  const lib = [...LIB, T('Running', 'cardio')], ws = weekly([1], [['Running', 1]]), measured = audit({ workouts: ws, templates: lib, now }).measure; assert.match(leftovers(plan({ picked: [add('glutes')], routines: [], templates: lib, workouts: ws, measured }).unplaced).join(' '), /couldn't find a training day.*Hip Thrust/);
});

// Shaped like a real calendar: saved upper routines run now and then, everything else logged by hand under changing names. The lifts are made up.
const EXTRA = [T('Leg Press Horizontal (Machine)', 'quadriceps', ['glutes', 'hamstrings']), T('Hip Abduction (Machine)', 'abductors'), T('Crunch (Machine)', 'abdominals'), T('Leg Extension pin loaded', 'quadriceps', [], { is_custom: true })], BIG = [...LIB, ...EXTRA];
const LEG = [['Standing Calf Raise (Machine)', 3], ['Crunch (Machine)', 3], ['Seated Leg Curl (Machine)', 2], ['Leg Extension pin loaded', 2], ['Leg Press Horizontal (Machine)', 2], ['Hip Abduction (Machine)', 1]], UP = [...UA, ...UB];
const mixed = () => {
  const log = [[36, 'Upper'], [28, 'Upper'], [26, 'Legs abs'], [25, 'Upper'], [23, 'Legs abs'], [22, 'Upper'], [20, 'Legs abs'], [19, 'Upper B'], [16, 'Upper A'], [15, 'Legs abs'], [12, 'Upper'], [11, 'Legs abs'], [8, 'Upper A'], [7, 'Legs abs'], [6, 'Upper'], [5, 'Lower abs minimalist'], [4, 'Upper'], [3, 'Lower abs minimalist'], [2, 'Upper']];
  const workouts = log.map(([d, title]) => { const own = /^Upper [AB]$/.test(title); return { ...W(d - .5, /Leg|Lower/.test(title) ? LEG : title === 'Upper A' ? UA : title === 'Upper B' ? UB : UP), title, routine_id: own ? title : null }; });
  const routines = [R('Upper A', UA), R('Upper B', UB), R('Lower A', LOW)], a = audit({ workouts, templates: BIG, now }), picked = a.fix.filter(f => f.kind === 'add');
  return { a, workouts, p: plan({ picked, routines, templates: BIG, workouts, measured: a.measure }) };
};

test('leg days logged by hand are found, and the glute fix goes there', () => {
  const { a, p } = mixed(), day = p.days.find(x => x.kind === 'legs'), fix = a.fix.find(f => f.id === 'low-glutes');
  assert.equal(a.measure.workouts, 18); assert.equal(day.count, 8); assert.equal(a.measure.muscles.glutes.perWeek, 2); assert.equal(a.measure.muscles.abductors.perWeek, 2);
  assert.match(fix.why, /only help, mostly Leg Press Horizontal \(Machine\)\. We count those at half/);
  assert.deepEqual(day.changes.filter(c => c.muscle === 'glutes').map(c => [c.template.title, c.sets]), [['Hip Thrust (Barbell)', 2]]); assert.equal(p.after.glutes, 6);
  for (const x of [...p.routines, ...p.days.filter(x => x.kind !== 'legs')]) for (const c of x.changes) assert.equal(c.side, 'upper body', `${c.template.title} on ${x.r.title}`);
  assert.equal(p.unplaced.length, 0);
});
test('every change says where it comes from: the log, a study or our call', () => {
  const { p } = mixed(), why = p.days.find(x => x.kind === 'legs').changes[0].why;
  assert.deepEqual([...new Set(why.map(w => w.from))].sort(), ['call', 'log', 'study']); assert.match(why.map(w => w.text).join(' '), /Not counting abs, all of the sets on your leg days are leg work.*get 2 sets a week now, and would get about 6 with this plan.*about 2 times a week, so that adds about 4 a week/);
  for (const w of why) if (w.from === 'study') assert.ok(EVIDENCE[w.evidence]);
});
test('days are sorted by what was trained, not by their names', () => {
  const ws = weekly([1, 4], LOW, { r: 'Upper pump' }).map(w => ({ ...w, routine_id: null })), { p } = go(ws, [], [add('glutes', 3)]); assert.deepEqual(p.days.map(x => x.kind), ['legs']);
});
test('squats count fully for glutes and not for hamstrings, other leg lifts keep Hevy\'s tags', () => {
  const c = t => credit(T(t, 'quadriceps', ['glutes', 'hamstrings'])); for (const t of ['Squat (Barbell)', 'Goblet Squat', 'Front Squat (Barbell)']) assert.deepEqual(c(t), { quads: 1, glutes: 1 }, t);
  assert.deepEqual(c('Leg Press (Machine)'), { quads: 1, glutes: .5, hamstrings: .5 });
  assert.deepEqual([credit(T('Hip Abduction (Machine)', 'abductors')), credit(T('Hip Adduction (Machine)', 'adductors')), credit(T('Back Extension', 'lower_back', ['glutes']))], [{ abductors: 1 }, { adductors: 1 }, { lower_back: 1, glutes: .5 }]);
});
test('hip abduction counts for abductors even when Hevy files it under glutes', () => {
  for (const [title, second] of [['Clamshell', []], ['Fire Hydrants', []], ['Lateral Band Walks', ['abductors']], ['Lateral Leg Raises', ['abductors']]]) {
    assert.deepEqual(credit(T(title, 'glutes', second)), { abductors: 1 }, title);
    assert.deepEqual(credit(T(title, 'glutes', second, { pick: 'glutes' })).glutes, 1, `${title}, picked by hand`);
  }
  assert.deepEqual([credit(T('Hip Thrust (Barbell)', 'glutes')), credit(T('Glute Kickback (Machine)', 'glutes'))], [{ glutes: 1 }, { glutes: 1 }]);
});
test('the page script parses', () => { const r = spawnSync(process.execPath, ['--check', 'public/app.js'], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); });
// The page once said "adding about 5" for hamstrings while the chart went up by 9: 6 from leg curls and 3 credited to hip thrusts.
const THRUST = T('Hip Thrust (Machine)', 'glutes', ['hamstrings']), RDL = 'Romanian Deadlift (Barbell)', CURL = 'Seated Leg Curl (Machine)', twice = ex => [0, 7, 14, 21, 28].flatMap(w => [1, 4].map(d => W(w + d, ex)));
test('hip thrusts give no hamstring credit, so they can\'t inflate it', () => {
  assert.deepEqual(credit(THRUST), { glutes: 1 });
  const lib = [...LIB.filter(t => t.title !== 'Hip Thrust (Barbell)'), THRUST], ws = twice([[CURL, 3], ['Leg Extension (Machine)', 3]]), measured = audit({ workouts: ws, templates: lib, now }).measure;
  const p = plan({ picked: [add('glutes'), add('hamstrings', 5)], routines: [], templates: lib, workouts: ws, measured }); assert.equal(measured.muscles.hamstrings.perWeek, 6); assert.equal(p.after.hamstrings, 12); assert.equal(p.after.glutes, 6);
});
test('help from other added lifts is taken off what a fix still needs, or explained', () => {
  const ws = twice([[RDL, 1], ['Leg Extension (Machine)', 3]]), { p, measured } = go(ws, [], [add('hamstrings'), add('glutes', 3)]);
  assert.ok(p.after.glutes >= measured.muscles.glutes.perWeek + 3); assert.ok(!p.days[0].changes.some(c => c.muscle === 'glutes')); assert.match(say(p), /Your glutes already get enough help/);
  const more = go(ws, [], [add('hamstrings'), add('glutes', 6)]).p, why = more.days[0].changes.find(c => c.muscle === 'glutes').why.map(w => w.text).join(' ');
  assert.match(why, /About 3 of that is help from Romanian Deadlift \(Barbell\), which we added for something else/);
});
