// Fake lifters (plan section 11). 360 made-up logs from a fixed seed, so a failure can be replayed.
import test from 'node:test'; import assert from 'node:assert/strict';
import { audit, plan, routineCopy, GOALS, MUSCLES, LINES, SESSION_CAP, CUT_FROM, CUT_FLOOR } from '../public/engine.js'; import { EVIDENCE } from '../public/evidence.js'; import { cardData } from '../public/share.js';
import { T, LIB, now, D } from './helpers.mjs';
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const press = ['triceps', 'shoulders'], pull = ['biceps', 'upper_back'];
const ALL = [...LIB, T('Push Up', 'chest', press, { type: 'reps_only' }), T('Chin Up', 'lats', pull, { type: 'reps_only' }), T('Goblet Squat', 'quadriceps', ['glutes']), T('Floor Press (Dumbbell)', 'chest', press), T('Bent Over Row (Dumbbell)', 'upper_back', ['lats', 'biceps']), T('Triceps Dip', 'triceps', ['chest']), T('Deadlift (Barbell)', 'glutes', ['hamstrings', 'lower_back']), T('Shrug (Barbell)', 'traps'), T('Crunch', 'abdominals'),
  T('Running', 'cardio', [], { type: 'distance_duration' }), T('Rowing Machine', 'cardio', [], { type: 'distance_duration' }), T('Yoga', 'other', [], { type: 'duration' }), T('Burpee', 'full_body', [], { type: 'reps_only' }),
  ...Array.from({ length: 12 }, (_, i) => T(`My thing ${i} <b>&"'`, ['chest', 'lats', 'shoulders', 'biceps', 'quadriceps', 'other'][i % 6], [], { is_custom: true }))];
const has = re => ALL.filter(t => !t.is_custom && re.test(t.title)).map(t => t.id), G = { chest: has(/Bench|Chest|Push Up|Floor Press/), back: has(/Pull|Row -|Chin|Bent/), delts: has(/Lateral|Shoulder|Rear/), arms: has(/Curl \(Dumb|Tricep/), legs: has(/Squat|Leg|Deadlift|Thrust|Calf/), home: has(/Push Up|Chin|Goblet|Floor|Dumbbell\)|Crunch/), cardio: has(/Running|Rowing|Yoga/), custom: ALL.filter(t => t.is_custom).map(t => t.id) };
// name: [day templates, sessions a week, sets per lift, lifts per day]
const KINDS = {
  beginner: [[[...G.chest, ...G.back, ...G.legs]], [1, 3], [1, 3], [2, 4]], bro: [[G.chest, G.back, G.legs, G.delts, G.arms], [4, 6], [3, 6], [4, 6]], ppl: [[[...G.chest, ...G.delts], G.back, G.legs], [3, 6], [3, 5], [4, 7]],
  fullbody: [[[...G.chest, ...G.back, ...G.legs, ...G.delts, ...G.arms]], [2, 4], [2, 4], [5, 9]], home: [[G.home], [2, 5], [2, 4], [3, 6]], cardio: [[G.cardio], [2, 6], [1, 2], [1, 2]], custom: [[G.custom], [2, 4], [2, 4], [3, 6]],
  breaks: [[G.chest, G.back, G.legs], [2, 4], [3, 4], [3, 5]], messy: [[[...G.chest, ...G.back, ...G.custom, ...G.legs]], [1, 5], [1, 5], [1, 6]], huge: [[G.chest, G.back, G.legs, G.arms], [6, 7], [6, 10], [8, 10]],
};
function lifter(kind, seed) {
  const r = rng(seed), int = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = a => a[int(0, a.length - 1)], [days, freq, setN, exN] = KINDS[kind], per = int(...freq), weeks = kind === 'huge' ? 30 : int(1, 9), style = pick([null, 5, 7, 8, 9, 10, 'mix']), drift = pick([0, 0, .5, 1, -1]);
  const routines = days.map((pool, i) => { const ids = [...new Set(Array.from({ length: int(...exN) }, () => pick(pool)))]; return { id: `r${i}`, title: `Day ${i}`, folder_id: r() < .3 ? 5 : null, exercises: ids.map((id, j) => ({ index: j, title: id, rest_seconds: pick(['90', '120', null, 60]), notes: pick(['', 'slow']), exercise_template_id: id, supersets_id: r() < .2 ? 1 : null, sets: Array.from({ length: int(...setN) }, (_, k) => ({ index: k, type: k === 0 && r() < .2 ? 'warmup' : 'normal', weight_kg: 40, reps: 10 })) })) }; });
  const workouts = [];
  for (let w = 0; w < weeks; w++) for (let s = 0; s < per; s++) {
    const ro = routines[(w * per + s) % routines.length], ago = w * 7 + s * 7 / per + r() + (kind === 'breaks' ? (w > 1 ? 40 : 0) + (seed % 2) * 30 : 0);
    workouts.push({ id: `${w}-${s}`, title: ro.title, routine_id: r() < .1 ? null : ro.id, start_time: new Date(now - ago * D).toISOString(), exercises: ro.exercises.map(e => ({ title: e.title, exercise_template_id: e.exercise_template_id, sets: e.sets.map(x => ({ ...x, reps: int(4, 15), weight_kg: 60 - drift * w + (r() < .3 ? int(-6, 6) : 0), rpe: style === 'mix' ? pick([null, 6, 8, 10]) : style })) })) });
  }
  const templates = structuredClone(ALL);
  if (kind === 'messy') { // drop and mangle fields the way a real export might
    const bad = [undefined, null, '', NaN, -1, '8', {}];
    for (const w of workouts) { if (r() < .15) w.start_time = pick([null, 'nope', undefined]); if (r() < .1) w.exercises = pick([null, undefined, []]); if (r() < .1) delete w.title;
      for (const e of w.exercises ?? []) { if (r() < .1) e.exercise_template_id = pick([null, 'ghost']); if (r() < .1) e.sets = pick([null, undefined, [], [null]]); for (const s of e.sets ?? []) if (s) for (const k of ['reps', 'weight_kg', 'rpe', 'type']) if (r() < .15) s[k] = pick(bad); } if (r() < .1) w.exercises?.push(null); }
    for (const t of templates) { if (r() < .1) t.secondary_muscle_groups = pick([null, undefined]); if (r() < .05) t.title = pick([null, undefined, '']); if (r() < .05) t.primary_muscle_group = pick([null, 'mystery']); }
    if (r() < .5) routines.push({ id: 'x', title: null, exercises: pick([null, undefined, [null], []]) }, null); if (r() < .3) routines[0].exercises[0].sets = null;
  }
  if (kind === 'beginner' && seed % 9 === 0) workouts.length = 0; // signed up, never logged
  return { workouts, templates, routines: r() < .08 ? [] : routines };
}
const noNaN = (x, at) => { if (typeof x === 'number') assert.ok(Number.isFinite(x), `${at} is ${x}`); else if (typeof x === 'string') assert.doesNotMatch(x, /NaN|undefined|Infinity|\[object|\bnull\b/, at); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (k !== 'log') noNaN(v, `${at}.${k}`); };

const seen = { fix: 0, swap: 0, cut: 0, add: 0, zones: new Set(), up: 0, relaxOverlap: 0, unplaced: 0, capped: 0, empty: 0, days: 0 };
function check(L, goal, tag) {
  const frozen = JSON.stringify(L), a = audit({ ...L, now, goal }), kinds = m => a.fix.filter(f => f.muscle === m).map(f => f.kind), ids = [...a.fix, ...a.tips, ...a.relax, ...a.overlap].map(x => x.id);
  noNaN({ fix: a.fix, tips: a.tips, relax: a.relax, overlap: a.overlap, effort: a.effort, progress: a.progress }, tag); for (const [m, v] of Object.entries(a.measure.muscles)) { const { exercises, ...nums } = v; noNaN(nums, `${tag} ${m}`); }
  assert.equal(new Set(ids).size, ids.length, `${tag} repeats an item`); assert.ok(a.fix.length <= 5, tag); seen.zones.add(a.effort.zone); seen.fix += a.fix.length; seen.capped += a.more > 0; seen.empty += a.measure.empty; seen.up += Object.values(a.progress.muscles).includes('up');
  for (const x of [...a.fix, ...a.tips, ...a.relax, ...a.overlap, a.effort]) { assert.ok(x.title && x.why && EVIDENCE[x.evidence] && ['Strong', 'Decent', 'Weak'].includes(x.sure), `${tag} ${x.id}`); assert.doesNotMatch(x.title + x.why, /wasted|useless|junk|\u2014/i); }
  // Nothing argues with anything else.
  for (const { id } of MUSCLES) assert.ok(kinds(id).length <= 1, `${tag} ${id} gets ${kinds(id)}`);
  const ease = a.tips.some(t => t.id === 'ease-off'), harder = a.fix.some(f => f.id === 'effort'), relaxFail = a.relax.some(x => x.id === 'fail'); assert.ok(!(ease && harder) && !(relaxFail && (harder || ease)), `${tag} effort`);
  if (ease) for (const m of a.effort.muscles) { assert.ok(!kinds(m).includes('add'), `${tag} says add and ease off for ${m}`); assert.ok(a.measure.muscles[m].perWeek >= LINES.good, `${tag} low volume ${m}`); }
  const ok = (a.relax.find(x => x.id === 'ok')?.why ?? '').toLowerCase(); for (const f of a.fix) if (f.muscle) assert.ok(!new RegExp(`(^|, | and )${f.muscle.replace('_', ' ')}(,|\\.| and )`).test(ok), `${tag} ${f.muscle} is both a fix and covered`);
  for (const f of a.fix) if (f.kind === 'split') assert.ok(a.measure.muscles[f.muscle].avgSession > SESSION_CAP);
  for (const o of a.overlap) { seen.swap++; assert.notEqual(o.swap.from, o.swap.to); assert.ok(o.exercises.includes(o.swap.from)); assert.ok(L.templates.some(t => t.id === o.swap.to)); for (const id of o.exercises) assert.ok(!L.templates.find(t => t.id === id).is_custom); assert.ok(!a.relax.some(x => x.exercises?.includes(o.swap.from) && x.muscle === o.muscle && x.exercises.every(e => o.exercises.includes(e)))); }
  seen.relaxOverlap += a.relax.some(x => x.id.startsWith('overlap'));
  // Routine changes.
  const adds = a.fix.filter(f => f.kind === 'add'), base = { routines: L.routines, templates: L.templates, workouts: L.workouts, measured: a.measure, goal }, before = m => a.measure.muscles[m].perWeek;
  for (const [picked, sameTime] of [[adds, false], [a.overlap, false], [[...adds, ...a.overlap], false], [[...adds, ...a.overlap], true]]) {
    const p = plan({ ...base, picked, sameTime }); noNaN({ after: p.after, un: p.unplaced.map(({ muscle, add }) => ({ muscle, ...(add && { add }) })), traded: p.traded }, `${tag} plan`); seen.unplaced += p.unplaced.length;
    if (picked === adds && adds.length) for (const f of adds) { const placed = [...p.routines, ...p.days].some(x => x.changes.some(c => c.muscle === f.muscle)); assert.ok(placed ? p.after[f.muscle] > before(f.muscle) : p.unplaced.some(u => u.muscle === f.muscle), `${tag} add ${f.muscle}`); }
    for (const x of [...p.routines, ...p.days]) for (const c of x.changes) { assert.ok(c.why.length, `${tag} says why`); noNaN(c.why, `${tag} why`); }
    seen.days += p.days.length;
    for (const x of p.routines) {
      const kindsHere = x.changes.map(c => c.type), copy = routineCopy(x).routine, old = Object.fromEntries((x.r.exercises ?? []).filter(Boolean).map(e => [e.exercise_template_id, 0])), work = e => (e.sets ?? []).filter(s => s && s.type !== 'warmup').length, count = {};
      for (const e of x.r.exercises.filter(Boolean)) old[e.exercise_template_id] += work(e); for (const e of copy.exercises) count[e.exercise_template_id] = (count[e.exercise_template_id] ?? 0) + work(e);
      assert.match(copy.title, /\(audit\)$/); assert.ok(!('id' in copy)); assert.ok(copy.exercises.length >= x.r.exercises.filter(Boolean).length, `${tag} lost an exercise`); noNaN(copy.exercises.map(e => e.sets.map(s => s.reps ?? 0)), tag);
      for (const c of x.changes) {
        if (c.type === 'add') { seen.add++; assert.ok(count[c.template.id] > (old[c.template.id] ?? 0), `${tag} add raises sets`); }
        if (c.type === 'cut') { seen.cut++; assert.equal(count[c.template.id], old[c.template.id] - c.sets, `${tag} cut lowers sets`); assert.ok(count[c.template.id] >= 1); assert.ok(p.after[c.muscle] >= CUT_FLOOR - 1e-9, `${tag} ${c.muscle} cut to ${p.after[c.muscle]}`); }
        if (c.type === 'swap') { assert.equal(count[c.from.id], undefined, `${tag} the old lift is gone`); assert.ok(copy.exercises.some(e => e.exercise_template_id === c.template.id)); }
      }
      if (!sameTime) assert.ok(!kindsHere.includes('cut'));
      const sum = o => Object.values(o).reduce((s, v) => s + v, 0), net = x.changes.reduce((s, c) => s + (c.type === 'add' ? c.sets : c.type === 'cut' ? -c.sets : 0), 0); assert.equal(sum(count), sum(old) + net, `${tag} set total`);
    }
    if (sameTime) { // cutting only lowers muscles that end at 11 or more
      const off = plan({ ...base, picked }); for (const { id, core } of MUSCLES) { assert.ok(p.after[id] <= off.after[id] + 1e-9); if (core && p.after[id] < off.after[id] - 1e-9) assert.ok(p.after[id] >= CUT_FLOOR - 1e-9, `${tag} ${id} dragged to ${p.after[id]}`); } assert.ok(p.traded.cut <= p.traded.added);
    }
  }
  if (!a.measure.empty) noNaN(cardData(a, {}), `${tag} card`);
  assert.equal(JSON.stringify(L), frozen, `${tag} changed the input`);
}
for (const kind of Object.keys(KINDS)) test(`36 ${kind} logs`, () => { const goals = Object.keys(GOALS); for (let i = 0; i < 36; i++) { const seed = i * 101 + kind.length * 7919 + kind.charCodeAt(0); check(lifter(kind, seed), goals[i % goals.length], `${kind} seed ${seed}`); } });
test('the logs actually reach every feature', () => {
  for (const k of ['fix', 'swap', 'cut', 'add', 'up', 'relaxOverlap', 'unplaced', 'capped', 'empty', 'days']) assert.ok(seen[k] > 0, `${k}: ${seen[k]}`); assert.deepEqual([...seen.zones].sort(), ['easy', 'good', 'grinding', 'unknown']); assert.ok(CUT_FROM > CUT_FLOOR);
});
test('cardio and custom only logs are never judged on movement', () => {
  for (let i = 0; i < 20; i++) for (const k of ['cardio', 'custom']) { const a = audit({ ...lifter(k, i + 1), now }); assert.equal(a.overlap.length, 0); assert.ok(!a.relax.some(x => x.id.startsWith('overlap'))); assert.ok(!a.tips.some(t => /^(gap|swap)/.test(t.id))); assert.equal(a.progress.lifts.length, 0); }
});
