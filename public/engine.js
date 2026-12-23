// The audit engine. Pure functions, no DOM, no network. Takes data in Hevy API shape.
import { movement, equipment, plain, REAR } from './movements.js';
import { progress } from './progress.js';

export const MUSCLES = [
  { id: 'chest', name: 'Chest', core: true },
  { id: 'lats', name: 'Lats', core: true },
  { id: 'upper_back', name: 'Upper back', core: true },
  { id: 'side_delts', name: 'Side delts', core: true },
  { id: 'rear_delts', name: 'Rear delts', core: true },
  { id: 'biceps', name: 'Biceps', core: true },
  { id: 'triceps', name: 'Triceps', core: true },
  { id: 'quads', name: 'Quads', core: true },
  { id: 'hamstrings', name: 'Hamstrings', core: true },
  { id: 'glutes', name: 'Glutes', core: true },
  { id: 'calves', name: 'Calves', core: true },
  { id: 'front_delts', name: 'Front delts' },
  { id: 'abs', name: 'Abs' },
  { id: 'traps', name: 'Traps' },
  { id: 'forearms', name: 'Forearms' },
  { id: 'lower_back', name: 'Lower back' },
  { id: 'abductors', name: 'Hip abductors' },
  { id: 'adductors', name: 'Inner thighs' },
];
export const nameOf = id => MUSCLES.find(m => m.id === id)?.name ?? id;

export const GOALS = {
  balanced: { name: 'Balanced', focus: [] },
  vtaper: { name: 'V-taper', focus: ['lats', 'side_delts'] },
  arms: { name: 'Bigger arms', focus: ['biceps', 'triceps'] },
  legs: { name: 'Legs and glutes', focus: ['quads', 'hamstrings', 'glutes'] },
};

// Weekly fractional set lines, from the tiers in Pelland et al.
export const LINES = { min: 4, good: 10.5, more: 18.5, max: 29.5 };
export const SESSION_CAP = 11; // Remmert et al.
export const CUT_FROM = 19, CUT_FLOOR = 11; // Same gym time only trims muscles at 19+ and never leaves one under 11.
// Most sets we'll add to one workout. Our own limit to keep sessions doable, not a number from a study.
export const ADD_CAP = 6, LIFT_CAP = 4; // per workout, and per lift in it
const FIX_CAP = 5;
export const tierOf = x => x < LINES.min ? 'low' : x < LINES.good ? 'best' : x < LINES.more ? 'more' : x < LINES.max ? 'small' : 'tiny';

const DIRECT = { abdominals: 'abs', biceps: 'biceps', triceps: 'triceps', forearms: 'forearms', quadriceps: 'quads', hamstrings: 'hamstrings', calves: 'calves', glutes: 'glutes', lats: 'lats', upper_back: 'upper_back', traps: 'traps', chest: 'chest', lower_back: 'lower_back', abductors: 'abductors', adductors: 'adductors' };
// Two growth studies had people squat. The glutes grew (as much as from hip thrusts in one) and the hamstrings didn't, so squats go by that instead of Hevy's tags. See `glutes` in evidence.js.
const SQUATS = ['quads:squat', 'quads:wide-squat'];
const SIDE = /\blat(eral)? raise|side (lateral|raise)|upright row/i;
const DELTS = ['side_delts', 'rear_delts']; // what an unclear shoulder lift might really train, since we count it as front
const PULLS = ['lats', 'upper_back', 'traps'];

// Lifts we can't place from what Hevy tells us, and why. Null means we can.
// "missing": Hevy sent no details. "muscle": it's tagged full body, other or nothing. "shoulder": the name doesn't say front, side or rear.
// Cardio and neck come back null on purpose: we know what they are, we just don't count them.
export const LEAVE_OUT = 'skip';
const FRONT = /press|front|anterior|military|\bohp\b/;
export function unclear(t) {
  if (!t || t.missing) return 'missing';
  const p = t.primary_muscle_group, name = plain(t.title);
  if (p === 'shoulders') return REAR.test(name) || SIDE.test(t.title ?? '') || FRONT.test(name) || /_delts:/.test(movement({ title: t.title }).key) ? null : 'shoulder';
  return Object.hasOwn(DIRECT, p ?? '') || p === 'cardio' || p === 'neck' ? null : 'muscle';
}
// Puts the muscles someone picked onto their exercise list. Only lifts we couldn't place can be changed.
// A lift Hevy sent no details for gets a stand-in, so its sets count, but it never goes into a routine (see pickExercise).
export function withPicks({ workouts, templates, picks }) {
  const ok = id => Object.hasOwn(picks ?? {}, id) && (picks[id] === LEAVE_OUT || MUSCLES.some(m => m.id === picks[id]));
  const list = (templates ?? []).filter(Boolean), out = list.map(t => ok(t.id) && unclear(t) ? { ...t, pick: picks[t.id] } : t), known = new Set(list.map(t => t.id));
  for (const w of workouts ?? []) for (const ex of w?.exercises ?? []) {
    const id = ex?.exercise_template_id;
    if (!id || known.has(id) || !ok(id)) continue;
    known.add(id); out.push({ id, title: ex.title ?? 'Unknown exercise', primary_muscle_group: null, secondary_muscle_groups: [], is_custom: true, missing: true, pick: picks[id] });
  }
  return out;
}

// Which muscles one set counts toward: 1 = direct, 0.5 = indirect.
// Hevy has a single "shoulders" group, so delts are split using the exercise name.
// A muscle the person picked themselves (see withPicks) wins over Hevy's tag.
export function credit(t) {
  const out = {};
  if (t.pick === LEAVE_OUT) return out;
  const add = (m, w) => { if (m) out[m] = Math.max(out[m] ?? 0, w); };
  const p = t.primary_muscle_group, title = t.title ?? '', main = t.pick ?? DIRECT[p];
  if (t.pick) add(t.pick, 1);
  else if (p === 'shoulders') {
    if (REAR.test(plain(title))) add('rear_delts', 1);
    else if (SIDE.test(title)) add('side_delts', 1);
    else { add('front_delts', 1); if (/press/i.test(title)) add('side_delts', 0.5); }
  } else {
    add(DIRECT[p], 1);
    if (REAR.test(plain(title))) add('rear_delts', 1); // some libraries file these under upper back
  }
  for (const s of t.secondary_muscle_groups ?? []) {
    if (s === 'shoulders') { if (p !== 'shoulders') add(PULLS.includes(main) ? 'rear_delts' : 'front_delts', 0.5); }
    else add(DIRECT[s], 0.5);
  }
  if (p === 'quadriceps' && SQUATS.includes(movement(t).key)) { out.glutes = 1; delete out.hamstrings; }
  if (p === 'glutes' && movement(t).key === 'glutes:hip-thrust') delete out.hamstrings; // same study: they barely grew
  // Hevy files some hip abduction under glutes and some under abductors. Same movement, so it all counts as abductors.
  if (!t.pick && p === 'glutes' && movement(t).key === 'glutes:abduction') { out.abductors = 1; delete out.glutes; }
  return out;
}

const DAY = 864e5;
export const isWork = s => !!s && s.type !== 'warmup' && ((s.reps ?? 0) > 0 || (s.duration_seconds ?? 0) > 0);
const rated = s => typeof s.rpe === 'number' && s.rpe >= 1 && s.rpe <= 10;
export const r1 = x => Math.round(x * 10) / 10;

export function measure({ workouts, templates, now = Date.now() }) {
  const byId = new Map((templates ?? []).filter(Boolean).map(t => [t.id, t]));
  const all = (workouts ?? []).filter(w => w?.start_time).map(w => ({ ...w, t: Date.parse(w.start_time) })).filter(w => w.t <= now + DAY).sort((a, b) => a.t - b.t);
  const blank = () => Object.fromEntries(MUSCLES.map(m => [m.id, { direct: 0, indirect: 0, total: 0, perWeek: 0, sessions: 0, avgSession: 0, rated: 0, maxed: 0, exercises: {} }]));
  if (!all.length) return { empty: true, muscles: blank(), workouts: 0, weeks: 0, sets: 0, reps: {}, rpe: {}, unknown: [], unplaced: [], window: null, stale: false, daysOff: 0, log: [] };
  // Coming back from a break: audit the last 4 weeks they actually trained.
  const last = all.at(-1).t, stale = now - last > 14 * DAY, end = stale ? last + 1 : now, start = end - 28 * DAY;
  const win = all.filter(w => w.t >= start && w.t <= end + DAY);
  const older = all.some(w => w.t < start);
  // One break of more than 10 days doesn't count against you: leave out all of it but a normal week between workouts.
  // Two or more gaps that long is just how they train. Under 3 workouts is too little to call a normal week, so use the full 4 weeks.
  const from = older ? start : Math.max(start, all[0].t), marks = [from, ...win.map(w => w.t), end];
  const gaps = marks.slice(1).map((t, i) => t - marks[i]).filter(g => g > 10 * DAY);
  const daysOff = gaps.length === 1 && win.length >= 3 ? Math.round(gaps[0] / DAY - 7) : 0;
  const weeks = Math.min(4, Math.max(1, (end - from - daysOff * DAY) / (7 * DAY)));
  const muscles = blank(), unknown = new Set(), unplaced = new Map(), log = [];
  let sets = 0, repSets = 0, inRange = 0, rpeN = 0, rpeClose = 0, rpeEasy = 0, rpeMax = 0;
  for (const w of win) {
    const ses = {}, did = new Map();
    for (const ex of w.exercises ?? []) {
      if (!ex) continue;
      const t = byId.get(ex.exercise_template_id);
      const work = (ex.sets ?? []).filter(isWork);
      if (!work.length) continue;
      const why = unclear(t), id = ex.exercise_template_id;
      if (why && id) {
        const u = unplaced.get(id) ?? { id, title: t?.title ?? ex.title ?? 'Unknown exercise', why, custom: t?.is_custom === true, pick: t?.pick ?? null, partly: !!t && Object.keys(credit(t)).length > 0, sets: 0 };
        u.sets += work.length; unplaced.set(id, u);
      }
      if (!t) { unknown.add(ex.title ?? 'Unknown exercise'); continue; }
      const c = credit(t), keys = Object.entries(c);
      if (!keys.length) continue; // cardio, full body, other
      sets += work.length;
      for (const s of work) {
        if (s.reps > 0) { repSets++; if (s.reps >= 5 && s.reps <= 30) inRange++; }
        if (rated(s)) { rpeN++; if (s.rpe >= 7) rpeClose++; if (s.rpe <= 6) rpeEasy++; if (s.rpe >= 10) rpeMax++; }
      }
      for (const [m, wt] of keys) {
        const M = muscles[m], n = work.length * wt;
        if (wt === 1) M.direct += n; else M.indirect += n;
        ses[m] = (ses[m] ?? 0) + n;
        const e = M.exercises[t.id] ??= { id: t.id, title: t.title, sets: 0, weight: wt };
        e.sets += work.length;
        for (const s of work) if (rated(s)) { M.rated++; if (s.rpe >= 10) M.maxed++; }
      }
      did.set(t.id, (did.get(t.id) ?? 0) + work.length);
    }
    for (const [m, n] of Object.entries(ses)) if (n >= 1) { muscles[m].sessions++; muscles[m].avgSession += n; }
    log.push([...did].map(([id, n]) => ({ t: byId.get(id), sets: n })));
  }
  for (const M of Object.values(muscles)) {
    M.avgSession = M.sessions ? M.avgSession / M.sessions : 0;
    M.direct /= weeks; M.indirect /= weeks; M.sessions /= weeks;
    M.perWeek = M.direct + M.indirect; M.total = M.perWeek;
  }
  return { empty: false, muscles, workouts: win.length, weeks, daysOff, sets, stale, window: { start: win[0]?.t ?? start, end: win.at(-1)?.t ?? end }, unknown: [...unknown], unplaced: [...unplaced.values()].sort((a, b) => b.sets - a.sets), log,
    reps: { sets: repSets, share: repSets ? inRange / repSets : null }, rpe: { sets: rpeN, logged: sets ? rpeN / sets : 0, close: rpeN ? rpeClose / rpeN : null, easy: rpeN ? rpeEasy / rpeN : null, maxed: rpeN ? rpeMax / rpeN : null } };
}

// Says so on the page whenever a break was left out, and how much training the weekly numbers rest on.
export const breakNote = m => m.daysOff ? ` You took a break, so we left out about ${m.daysOff} days of it. The weekly numbers come from the other ${Math.round(m.weeks * 7)} days.` : '';

const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const low1 = s => s.charAt(0).toLowerCase() + s.slice(1);
const n1 = x => String(r1(x));

const gets = name => /s$/.test(name) ? 'get' : 'gets', it = name => /s$/.test(name) ? 'them' : 'it';
const pct = x => `${Math.round(x * 100)}%`;

// Swaps we have a study for. "Twins" are two exercises with the same movement key in one session.
const SWAPS = [
  { from: 'chest:flat-press', gap: 'chest_upper', to: ['chest:incline-press'], muscle: 'chest', evidence: 'incline', move: 'incline',
    why: 'They do almost the same job, and we don\'t see any incline work in the workouts we read. Incline grew the upper chest more at one of three spots in a study of untrained men.' },
  { from: 'triceps:pushdown', gap: 'triceps_stretched', to: ['triceps:overhead'], muscle: 'triceps', evidence: 'overhead', move: 'overhead',
    why: 'They do almost the same job, and we don\'t see any overhead work in the workouts we read. One 12 week study saw more triceps growth overhead than with arms at the sides (20% vs 14%).' },
  { from: 'hamstrings:lying-curl', gap: 'hamstrings_stretched', to: ['hamstrings:seated-curl'], muscle: 'hamstrings', evidence: 'legcurl', move: 'seatedcurl',
    why: 'They do almost the same job, and we don\'t see any seated curls in the workouts we read. One 12 week study saw more hamstring growth seated than lying (14% vs 9%).' },
  { from: 'calves:seated', gap: 'gastroc', to: ['calves:straight-knee'], muscle: 'calves', evidence: 'calf', move: 'calf',
    why: 'They do almost the same job, and we don\'t see any straight leg calf work in the workouts we read. The big calf muscle barely grew from seated raises in one small study of beginners.' },
];

// Could be training anything, and nobody has said what. Hevy's own full body lifts are at least known by name.
const mystery = u => (!u.pick || u.pick === LEAVE_OUT) && (u.why === 'missing' || (u.why === 'muscle' && u.custom));
// What each muscle's direct work covers. "blind" means some of it is custom or unclear, so we can't call anything missing.
function coverage(m) {
  const out = Object.fromEntries(MUSCLES.map(x => [x.id, { regions: {}, keys: new Set(), blind: m.unknown.length > 0 || m.unplaced.some(mystery) }]));
  for (const day of m.log) for (const { t, sets } of day) {
    const mv = movement(t);
    for (const [mus, w] of Object.entries(credit(t))) if (w === 1) {
      if (!mv.known) { out[mus].blind = true; continue; }
      out[mus].keys.add(mv.key);
      for (const r of mv.regions) out[mus].regions[r] = (out[mus].regions[r] ?? 0) + sets;
    }
  }
  return out;
}

// What we can say about pairs with no gap. Most of it is anatomy, so most of it is Weak.
const FINE = {
  'side_delts:lateral-raise': { why: 'They overlap, and that\'s fine if you like both. Dumbbell and cable raises grew the side delts about the same in one 8 week study of 24 trained lifters, so either one works too.', evidence: 'raises' },
  'biceps:curl': { why: 'They overlap, and that\'s fine if you like both. Even two quite different curls grew the arm flexors about the same overall in one 12 week study of untrained adults.', evidence: 'curls' },
  'lats:vertical-pull': { why: 'They overlap, and that\'s fine if you like both. We\'re going by anatomy here. We didn\'t find a finished growth study comparing back exercises.', evidence: 'overlap' },
};
FINE['upper_back:row'] = FINE['lats:vertical-pull'];
const FINE_REST = { why: 'They overlap, and that\'s fine if you like both. Every set still counts. One review of 8 studies suggests near copies may not add much variety, but that\'s no reason to drop a lift you enjoy.', evidence: 'overlap' };

function findOverlap(m, cover, templates) {
  const groups = new Map(), overlap = [], fine = [];
  for (const day of m.log) {
    const by = {};
    for (const x of day) {
      const mv = movement(x.t);
      if (mv.known) for (const [mus, w] of Object.entries(credit(x.t))) if (w === 1) ((by[mus + ' ' + mv.key] ??= [])).push(x);
    }
    for (const [k, xs] of Object.entries(by)) for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) {
      const pairs = groups.get(k) ?? groups.set(k, new Map()).get(k), flip = pairs.has(xs[j].t.id + '\n' + xs[i].t.id), [a, b] = flip ? [xs[j], xs[i]] : [xs[i], xs[j]];
      const p = pairs.get(a.t.id + '\n' + b.t.id) ?? { a: a.t, b: b.t, days: 0, sa: 0, sb: 0 };
      p.days++; p.sa += a.sets; p.sb += b.sets; pairs.set(a.t.id + '\n' + b.t.id, p);
    }
  }
  const gear = {};
  for (const day of m.log) for (const x of day) { const e = equipment(x.t.title); gear[e] = (gear[e] ?? 0) + x.sets; }
  for (const [k, pairs] of groups) {
    const [mus, key] = k.split(' '), p = [...pairs.values()].filter(x => x.days >= 2).sort((x, y) => y.days - x.days || y.sa + y.sb - x.sa - x.sb)[0];
    if (!p) continue; // once is a one-off
    const rule = SWAPS.find(s => s.from === key && s.muscle === mus), c = cover[mus];
    const gap = rule && !c.blind && !c.regions[rule.gap];
    const to = gap && templates.filter(t => t && !t.is_custom && rule.to.includes(movement(t).key) && credit(t)[mus] === 1)
      .map((t, i) => ({ t, s: (gear[equipment(t.title)] ?? 0) - (/single|one arm|one leg/i.test(t.title) ? 1000 : 0) - i / 1000 })).sort((x, y) => y.s - x.s)[0]?.t;
    const base = { muscle: mus, exercises: [p.a.id, p.b.id], days: p.days };
    if (to) {
      const from = p.sa < p.sb ? p.a : p.b, keep = from === p.a ? p.b : p.a; // fewer sets goes, ties drop the later one
      overlap.push({ ...base, id: 'overlap-' + key.replace(':', '-'), kind: 'swap', swap: { from: from.id, to: to.id }, names: { from: from.title, to: to.title }, title: `Swap ${from.title} for ${to.title}`,
        why: `You do ${keep.title} and ${from.title} in the same session. ${rule.why} Both still count in full, so this is optional.`, evidence: rule.evidence, sure: 'Weak', move: rule.move });
    } else fine.push({ ...base, id: 'overlap-' + mus + '-' + key.replace(':', '-'), kind: 'fine', title: `${p.a.title} and ${p.b.title} in one session`,
      ...(FINE[key] ?? FINE_REST), sure: 'Weak' });
  }
  const by = (x, y) => y.days - x.days;
  return { overlap: overlap.sort(by), fine: fine.sort(by).slice(0, 2) };
}

// Reps left = 10 minus RPE.
function readEffort(m, core) {
  const r = m.rpe, base = { logged: r.logged ?? 0, close: r.close ?? null };
  if (!(r.logged >= 0.3)) return { ...base, zone: 'unknown', title: 'We can\'t tell how hard your sets are',
    why: `${r.sets ? `Only ${pct(r.logged)} of your sets have an RPE` : 'None of your sets have an RPE'}, so we won't guess. If you want this checked, log RPE in Hevy. 8 means you had 2 reps left in the tank.`, evidence: 'failure', sure: 'Decent' };
  if (r.easy > 0.5) return { ...base, zone: 'easy', title: 'Most of your sets stop early',
    why: `${pct(r.easy)} of the sets you rated had 4 or more reps left in the tank. Growth goes up as sets get closer to failure. Aim for 0 to 2 left.`, evidence: 'failure', sure: 'Decent' };
  // Low volume lifters are left out on purpose: with few sets, failure may help a little.
  const hot = r.maxed > 0.5 ? core.filter(c => { const M = m.muscles[c.id]; return M.rated && M.maxed / M.rated > 0.5 && M.perWeek >= LINES.good && (Math.round(M.sessions) >= 3 || M.perWeek >= CUT_FROM); }) : [];
  if (hot.length) return { ...base, zone: 'grinding', muscles: hot.map(c => c.id), title: 'You take most sets to failure, and you train a lot',
    why: `${pct(r.maxed)} of the sets you rated had nothing left in the tank. You still grow that way, but you probably don't need it on every set.`, evidence: 'reserve', sure: 'Decent' };
  return { ...base, zone: 'good', title: r.maxed > 0.5 ? 'You take most sets to failure' : 'Your sets are hard enough',
    why: r.maxed > 0.5 ? 'At your number of sets, that\'s fine. It may even help a little when you only do a few sets. Stopping 1 to 2 reps short is fine too.'
      : `${pct(r.close)} of the sets you rated had 0 to 3 reps left in the tank. 0 to 2 is a good target, and 3 isn't a problem.`, evidence: r.maxed > 0.5 ? 'onesets' : 'failure', sure: r.maxed > 0.5 ? 'Weak' : 'Decent' };
}

const helper = M => { const e = Object.values(M.exercises).sort((a, b) => b.sets - a.sets)[0]; return e?.title ? `, mostly ${e.title}` : ''; };
export function audit(input) {
  const m = measure(input), focus = GOALS[input.goal ?? 'balanced']?.focus ?? [], templates = (input.templates ?? []).filter(Boolean);
  if (m.empty) return { measure: m, fix: [], tips: [], relax: [], overlap: [], more: 0, effort: { zone: 'unknown', logged: 0, close: null, title: 'We can\'t tell how hard your sets are', why: 'There are no workouts to read yet.', evidence: 'failure', sure: 'Decent' }, progress: { lifts: [], muscles: {} } };
  let fix = []; const tips = [], relax = [], M = m.muscles, core = MUSCLES.filter(x => x.core);
  const trend = progress({ workouts: input.workouts, templates, end: m.window.end });
  for (const { id, name } of core) {
    const x = M[id].perWeek, f = focus.includes(id), crowded = M[id].avgSession > SESSION_CAP;
    // One job per muscle: add, spread out or trim. Never two at once.
    if (x < LINES.min) {
      const add = f ? Math.min(6, Math.ceil(11 - x)) : Math.ceil(6 - x);
      fix.push({ id: 'low-' + id, kind: 'add', muscle: id, add, rank: 30 + (LINES.min - x) + (f ? 5 : 0), title: x < 0.05 ? `We don't see anything for your ${low1(name)}` : `${name} ${gets(name)} about ${n1(x)} ${r1(x) === 1 ? 'set' : 'sets'} a week`,
        why: `Around 4 a week is where studies start picking up growth. Adding about ${add} puts you ${f ? 'on track for a focus muscle' : 'in the range where each set does the most'}.${M[id].direct < 0.05 && x >= 0.05 ? ` All of it comes from lifts where your ${low1(name)} only help${/s$/.test(name) ? '' : 's'}${helper(M[id])}. We count those at half.` : ''}`, payoff: 'Big', evidence: 'volume', sure: 'Strong' });
    } else if (f && x < LINES.good) {
      const add = Math.min(6, Math.ceil(11 - x));
      fix.push({ id: 'focus-' + id, kind: 'add', muscle: id, add, rank: 20 + (11 - x) / 10, title: `${name} could use more, since ${/s$/.test(name) ? 'they\'re' : 'it\'s'} your focus`,
        why: `You're at ${n1(x)} a week, which already works. Adding about ${add} should grow ${it(name)} a bit more, just with less return per set.`, payoff: 'Medium', evidence: 'volume', sure: 'Strong' });
    } else if (crowded) fix.push({ id: 'split-' + id, kind: 'split', muscle: id, rank: 12, title: `Split ${low1(name)} across more days`,
      why: `You average ${n1(M[id].avgSession)} sets in one session. Past about 11, more sets that day stop showing a clear benefit.`, payoff: 'Medium', evidence: 'session', sure: 'Decent' });
    else if (x >= LINES.more && !f) fix.push({ id: 'trim-' + id, kind: 'trim', muscle: id, rank: 8, title: `${name} ${gets(name)} ${n1(x)} sets a week`,
      why: `Extra sets still help up here, just less each. Cutting about ${Math.round(x - 14)} would save time or free up room for something you're missing.`, payoff: 'Saves time', evidence: 'volume', sure: 'Decent' });
  }
  // Sets we couldn't place might belong here, so say the number could be too low.
  for (const f of fix) if (f.kind === 'add') {
    const n = m.unplaced.filter(u => !u.pick && (u.why === 'shoulder' ? DELTS.includes(f.muscle) : mystery(u))).length;
    if (n) f.why += ` We couldn't place ${n === 1 ? 'one of your lifts' : `${n} of your lifts`}, so the real number could be higher.`;
  }
  for (const f of fix) if (trend.muscles[f.muscle] === 'up') {
    f.rank -= 15; if (f.payoff === 'Big') f.payoff = 'Medium';
    f.why += trend.machines[f.muscle] ? ' Your weights for it are going up though. If that\'s on the same machines, what you\'re doing is working and this can wait.' : ' Your lifts for it are going up though, so what you\'re doing is working and this can wait.';
  }
  const effort = readEffort(m, core);
  if (effort.zone === 'easy') fix.push({ id: 'effort', kind: 'effort', rank: 18, title: 'Push more of your sets closer to failure', why: effort.why, payoff: 'Medium', evidence: 'failure', sure: 'Decent' });
  if (effort.zone === 'grinding') tips.push({ id: 'ease-off', title: `Leave 1 to 2 reps in the tank on ${effort.muscles.length > 3 ? 'most sets' : list(effort.muscles.map(x => low1(nameOf(x))))}`,
    why: 'Failure may stretch out recovery, which could matter more when you train a muscle this much. We didn\'t find a study that tested that link directly, so it\'s our reasoning.', evidence: 'recovery', sure: 'Weak' });

  const cover = coverage(m), { overlap, fine } = findOverlap(m, cover, templates);
  const missing = (mus, key, gap) => cover[mus].keys.has(key) && !cover[mus].blind && !cover[mus].regions[gap] && !overlap.some(o => o.muscle === mus);
  if (missing('hamstrings', 'hamstrings:lying-curl', 'hamstrings_stretched')) tips.push({ id: 'swap-ham', title: 'Try seated leg curls instead of lying', why: 'One 12 week study saw more hamstring growth seated (14% vs 9%).', evidence: 'legcurl', sure: 'Weak', move: 'seatedcurl' });
  if (missing('triceps', 'triceps:pushdown', 'triceps_stretched')) tips.push({ id: 'swap-tri', title: 'Swap some pushdowns for overhead extensions', why: 'Working overhead grew the triceps more than arms at the sides (20% vs 14%) in one study.', evidence: 'overhead', sure: 'Weak', move: 'overhead' });
  if (missing('calves', 'calves:seated', 'gastroc')) tips.push({ id: 'swap-calf', title: 'Do calf raises standing, not seated', why: 'The big calf muscle barely grew from seated raises in one small study of beginners.', evidence: 'calf', sure: 'Weak', move: 'calf' });
  // Enough triceps sets, but all of them from pressing.
  if (M.triceps.perWeek >= LINES.min && !cover.triceps.blind && (cover.triceps.regions.triceps_long ?? 0) / m.weeks < 1) tips.push({ id: 'gap-triceps-long', title: 'Your triceps only get pressing',
    why: 'In one study of young men, bench press grew the outer head of the triceps more, and lying triceps presses grew the long head more. If you want both, make a few of your triceps sets extensions.', evidence: 'pressing', sure: 'Weak', move: 'longhead' });

  const flagged = new Set(fix.map(f => f.muscle)), ok = core.filter(c => !flagged.has(c.id) && M[c.id].perWeek >= LINES.min).map(c => c.name);
  if (ok.length) relax.push({ id: 'ok', title: `${ok.length} ${ok.length === 1 ? 'muscle is' : 'muscles are'} already covered`, why: `${list(ok.map((s, i) => i ? low1(s) : s))}. You could add sets, but you don't need to.`, evidence: 'volume', sure: 'Strong' });
  const once = core.filter(c => M[c.id].sessions > 0.4 && M[c.id].sessions < 1.4 && M[c.id].perWeek >= LINES.min && M[c.id].avgSession <= SESSION_CAP).map(c => low1(c.name));
  const crowded = fix.some(f => f.kind === 'split');
  if (once.length || !crowded) relax.push({ id: 'freq', title: once.length ? `Training ${list(once.slice(0, 3))} once a week` : 'Whether to train each muscle 2 or 3 times a week', why: 'With the same weekly sets, 1 to 3 days per muscle come out about even for size. Pick what fits your schedule.', evidence: 'frequency', sure: 'Decent' });
  if (m.reps.share >= 0.8) relax.push({ id: 'reps', title: 'Finding the perfect rep range', why: `${pct(m.reps.share)} of your sets are between 5 and 30 reps. Anywhere in there builds similar size if the set is hard.`, evidence: 'reps', sure: 'Strong' });
  if (effort.zone === 'good' && m.rpe.close >= 0.6 && m.rpe.maxed <= 0.5) relax.push({ id: 'fail', title: 'Going to failure every set', why: 'You\'re already close enough. Stopping 1 to 2 reps short grew the quads about the same as failure in trained lifters over 8 weeks.', evidence: 'reserve', sure: 'Decent' });
  relax.push(...fine);
  relax.push({ id: 'partials', title: 'Lengthened partials', why: 'In trained lifters they grew arms about the same as full reps. Do them if you like them.', evidence: 'partials', sure: 'Decent' });
  fix.sort((a, b) => b.rank - a.rank);
  // Five at most. How hard you train and packed sessions keep a spot, so the list is never five missing muscles and nothing else.
  const more = Math.max(0, fix.length - FIX_CAP), keep = ['effort', 'split'].map(k => fix.find(f => f.kind === k)).filter(Boolean);
  if (more) fix = fix.filter(f => keep.includes(f) || fix.filter(x => !keep.includes(x)).indexOf(f) < FIX_CAP - keep.length);
  return { measure: m, fix, tips, relax, overlap, effort, progress: trend, more };
}

// Turning picked fixes into routine changes.
const DEFAULTS = {
  chest: /^(chest fly|cable fly|bench press \(dumbbell)/i, lats: /^lat pulldown \(cable\)/i, upper_back: /^(seated cable row|seated row)/i, side_delts: /^(single arm )?lateral raise \((dumbbell|cable)\)/i, rear_delts: /^(rear delt reverse fly|face pull)/i,
  biceps: /^bicep curl \((dumbbell|cable)\)/i, triceps: /^(overhead triceps? extension|triceps? extension) \(cable\)/i, quads: /^leg extension/i, hamstrings: /^seated leg curl/i, glutes: /^hip thrust/i, calves: /^(standing calf raise|calf press|calf extension)/i,
};
const PUSH = ['chest', 'front_delts', 'side_delts', 'triceps'], PULL = ['lats', 'upper_back', 'rear_delts', 'biceps', 'traps', 'forearms'], LEGS = ['quads', 'hamstrings', 'glutes', 'calves', 'abductors', 'adductors'];
const UPPER = [...PUSH, ...PULL];
const KIND = { legs: 'leg', push: 'push', pull: 'pull', upper: 'upper body', full: 'full body' };
const FITS = 0.25; // A routine is a leg day, a pull day and so on once a quarter of its sets are.

export function pickExercise(muscle, measured, templates, avoid = new Set()) {
  const pool = templates.filter(t => t && !t.missing && !avoid.has(t.id));
  // Something they already do, and first of all something Hevy files under this muscle.
  const main = new Set(pool.filter(t => DIRECT[t.primary_muscle_group] === muscle).map(t => t.id));
  const used = Object.values(measured.muscles[muscle].exercises).filter(e => e.weight === 1 && !avoid.has(e.id)).sort((a, b) => main.has(b.id) - main.has(a.id) || b.sets - a.sets)[0];
  return pool.find(t => t.id === used?.id) ?? pool.find(t => DEFAULTS[muscle]?.test(t.title) && credit(t)[muscle] === 1)
    ?? pool.find(t => !t.is_custom && credit(t)[muscle] === 1) ?? null;
}

const CORE = MUSCLES.filter(m => m.core).map(m => m.id);
const countSets = e => (e.sets ?? []).filter(s => s && s.type !== 'warmup').length;

// How many sets each side of the body gets in a list of [credit, sets]. A squat is one leg set, even though it trains two leg muscles.
function mix(items) {
  const out = { direct: {}, vol: {}, push: 0, pull: 0, legs: 0 };
  for (const [c, n] of items) {
    for (const [m, w] of Object.entries(c)) { out.vol[m] = (out.vol[m] ?? 0) + w * n; if (w === 1) out.direct[m] = (out.direct[m] ?? 0) + n; }
    const main = Object.keys(c).filter(m => c[m] === 1);
    for (const [k, g] of [['push', PUSH], ['pull', PULL], ['legs', LEGS]]) if (main.some(m => g.includes(m))) { out[k] += n; break; }
  }
  const total = out.push + out.pull + out.legs;
  out.share = ks => total ? ks.reduce((s, k) => s + out[k], 0) / total : 0;
  return out;
}
const often = f => f >= 1.5 ? `about ${Math.round(f)} times a week` : f >= 0.75 ? 'about once a week' : `about once every ${Math.round(1 / f)} weeks`;

// One routine out of a pile of workouts: the lifts done on the most days, as many as they usually do, in their usual order.
// Sets, reps and weights come from the last time each lift was done. Near copies are skipped unless they did both in one workout.
function usual(ds, byId) {
  const by = new Map(), sorted = [...ds].sort((a, b) => Date.parse(a.w.start_time) - Date.parse(b.w.start_time)), sizes = [];
  for (const d of sorted) {
    const items = d.items.filter(e => Object.keys(credit(byId.get(e.id))).length), today = new Set(); sizes.push(new Set(items.map(e => e.id)).size);
    items.forEach((e, i) => {
      const x = by.get(e.id) ?? { id: e.id, key: movement(byId.get(e.id)).key, days: new Set(), at: 0 };
      x.sets = today.has(e.id) ? [...x.sets, ...e.sets] : e.sets; if (!today.has(e.id)) x.at += i / items.length;
      today.add(e.id); x.days.add(d); x.last = Date.parse(d.w.start_time); by.set(e.id, x);
    });
  }
  const size = sizes.sort((a, b) => a - b)[Math.floor(sizes.length / 2)], out = [], together = (a, b) => [...a.days].some(d => b.days.has(d));
  for (const x of [...by.values()].sort((a, b) => b.days.size - a.days.size || b.last - a.last)) if (out.length < size && !out.some(o => o.key && o.key === x.key && !together(o, x))) out.push(x);
  return out.sort((a, b) => a.at / a.days.size - b.at / b.days.size).map(x => ({ exercise_template_id: x.id, title: byId.get(x.id).title, supersets_id: null, rest_seconds: null, notes: '', sets: x.sets }));
}

// Workouts that didn't come from a saved routine, sorted by what was trained in them, not by their names.
function handDays(loose, byId, weeks) {
  const by = {};
  for (const w of loose) {
    const items = (w.exercises ?? []).filter(e => byId.has(e?.exercise_template_id)).map(e => ({ id: e.exercise_template_id, sets: (e.sets ?? []).filter(isWork) })).map(e => ({ ...e, n: e.sets.length })).filter(e => e.n);
    const x = mix(items.map(e => [credit(byId.get(e.id)), e.n])), legs = x.share(['legs']);
    if (!(x.push + x.pull + x.legs)) continue; // cardio, abs, or nothing we can read
    const kind = legs >= 0.75 ? 'legs' : legs >= FITS ? 'full' : x.push >= 3 * x.pull ? 'push' : x.pull >= 3 * x.push ? 'pull' : 'upper';
    (by[kind] ??= []).push({ w, items });
  }
  // A push heavy upper day here and there doesn't make it a push day.
  const n = k => by[k]?.length ?? 0;
  if (n('upper') && n('upper') >= n('push') + n('pull')) { by.upper.push(...(by.push ?? []), ...(by.pull ?? [])); delete by.push; delete by.pull; }
  return Object.entries(by).map(([kind, ds]) => {
    const k = ds.length, sets = new Map(); for (const d of ds) for (const e of d.items) sets.set(e.id, (sets.get(e.id) ?? 0) + e.n / k);
    return { r: { id: `hand-${kind}`, title: `${KIND[kind].charAt(0).toUpperCase() + KIND[kind].slice(1)} day`, exercises: usual(ds, byId) }, hand: true, kind, count: k, last: Math.max(...ds.map(d => Date.parse(d.w.start_time))),
      freq: k / weeks, sets, pairs: ds.map(d => new Set(d.items.map(e => e.id))), ...mix([...sets].map(([id, v]) => [credit(byId.get(id)), v])), changes: [] };
  });
}

// Plans from what was logged: saved routines they ran, plus days they logged by hand.
// Takes picked add and swap items. With sameTime on, added sets are traded for cuts in the same routine.
export function plan({ picked, routines, templates, workouts, measured, sameTime = false, goal = 'balanced' }) {
  const after = Object.fromEntries(MUSCLES.map(m => [m.id, measured.muscles[m.id].perWeek])), unplaced = [], traded = { added: 0, cut: 0 };
  if (!measured.window) return { routines: [], days: [], after, unplaced, traded };
  const byId = new Map(templates.filter(t => t && !t.missing).map(t => [t.id, t])), { window: win, weeks } = measured; // Hevy might not accept a lift it sent no details for
  const recent = workouts.filter(w => { const t = Date.parse(w?.start_time); return t >= win.start && t <= win.end; });
  const shift = (t, sets, freq) => { for (const [m, w] of Object.entries(credit(t))) after[m] += sets * w * freq; };
  // A workout belongs to the routine it was started from. If that one is gone, say it was deleted and rebuilt, go by name.
  const mine = (routines ?? []).filter(Boolean), ids = new Set(mine.map(r => r.id));
  const owner = w => mine.find(r => ids.has(w.routine_id) ? w.routine_id === r.id : !!w.title && w.title === r.title);
  const own = recent.map(w => [w, owner(w)]);
  const all = mine.map(r => {
    const list = (r.exercises ?? []).filter(e => e?.exercise_template_id), sets = new Map();
    for (const e of list) sets.set(e.exercise_template_id, (sets.get(e.exercise_template_id) ?? 0) + countSets(e));
    return { r, list, sets, pairs: [new Set(sets.keys())], freq: own.filter(([, o]) => o === r).length / weeks, ...mix([...sets].map(([id, n]) => [credit(byId.get(id) ?? {}), n])), changes: [] };
  }).filter(x => x.list.length);
  const saved = all.filter(x => x.freq >= 0.25), idle = all.filter(x => !x.freq), usable = new Set(saved.map(x => x.r));
  const rs = [...saved, ...handDays(own.filter(([, o]) => !usable.has(o)).map(([w]) => w), byId, weeks)];
  const has = (x, id) => x.sets.has(id);
  const swaps = picked.filter(f => f.kind === 'swap'), dropped = new Set(swaps.map(f => f.swap.from));

  for (const f of swaps) {
    const from = byId.get(f.swap.from), to = byId.get(f.swap.to);
    const use = from && to ? rs.filter(x => !has(x, to.id) && x.pairs.some(p => p.has(from.id) && f.exercises.some(id => id !== from.id && p.has(id)))) : [];
    if (!use.length) { unplaced.push({ kind: 'swap', muscle: f.muscle, from: from?.title ?? null, to: to?.title ?? null }); continue; }
    for (const x of use) {
      const sets = x.sets.get(from.id);
      x.changes.push({ type: 'swap', muscle: f.muscle, from, template: to, sets });
      shift(from, -sets, x.freq); shift(to, sets, x.freq);
    }
  }
  for (const f of picked.filter(f => f.kind !== 'swap')) {
    // Never add sets to a lift that's being swapped out.
    const ex = pickExercise(f.muscle, measured, templates, dropped);
    const miss = (why, add = f.add, more = {}) => unplaced.push({ kind: 'add', why, muscle: f.muscle, add, exercise: ex?.title ?? null, ...more });
    if (!ex || !rs.length) { miss('none'); continue; }
    const group = PUSH.includes(f.muscle) ? 'push' : PULL.includes(f.muscle) ? 'pull' : 'legs', legs = group === 'legs', side = legs ? ['legs'] : ['push', 'pull'], sideOf = legs ? LEGS : UPPER;
    const there = x => has(x, ex.id) || x.changes.some(c => c.type === 'swap' && c.template.id === ex.id);
    // Leg work goes on days with leg work, and upper on upper. Push or pull days win over other upper days. A lift that's already there always fits.
    const ok = rs.filter(x => there(x) || x.share(side) >= FITS), best = ok.filter(x => there(x) || x.direct[f.muscle] || x.share([group]) >= FITS);
    if (!ok.length) {
      const old = idle.filter(x => x.direct[f.muscle] && x.share(side) >= FITS).sort((a, b) => b.direct[f.muscle] - a.direct[f.muscle])[0];
      if (old) miss('idle', f.add, { routine: old.r.title ?? 'Routine' }); else miss('nofit');
      continue;
    }
    const added = x => x.changes.filter(c => c.type === 'add');
    const room = x => Math.floor(Math.min(ADD_CAP - added(x).reduce((s, c) => s + c.sets, 0), SESSION_CAP - (x.vol[f.muscle] ?? 0) - added(x).reduce((s, c) => s + c.sets * (credit(c.template)[f.muscle] ?? 0), 0)));
    const fit = x => (there(x) ? 100 : 0) + Object.entries(x.vol).reduce((s, [m, v]) => s + (sideOf.includes(m) ? v : -v), 0) + 8 * x.freq - 4 * added(x).length;
    const open = [best, ok].map(xs => xs.filter(x => room(x) >= 2)).find(xs => xs.length) ?? [];
    const use = open.sort((a, b) => fit(b) - fit(a)).slice(0, f.add <= 3 ? 1 : 2);
    if (!use.length) { miss('full'); continue; }
    const total = use.reduce((s, x) => s + x.freq, 0), each = Math.min(LIFT_CAP, Math.max(2, Math.round(f.add / total)));
    let short = f.add; // what the fix asked for, minus what fits
    for (const x of use) { const sets = Math.min(each, room(x)); short -= sets * x.freq; x.changes.push({ type: 'add', muscle: f.muscle, template: ex, sets, existing: there(x), side: legs ? 'leg' : 'upper body', share: x.share(side) }); shift(ex, sets, x.freq); }
    if (Math.round(short) >= 2) miss('full', Math.round(short));
  }
  // Lifts added for one muscle can help another one too. Take sets back where that help already covers what a fix asked for.
  const asked = Object.fromEntries(picked.filter(f => f.kind !== 'swap').map(f => [f.muscle, measured.muscles[f.muscle].perWeek + f.add])), EPS = 1e-9;
  for (const x of rs) for (const c of x.changes.filter(c => c.type === 'add')) {
    const spare = n => Object.entries(credit(c.template)).every(([m, w]) => !(m in asked) || after[m] - n * w * x.freq >= asked[m] - EPS);
    while (c.sets > 2 && spare(1)) { c.sets--; shift(c.template, -1, x.freq); }
    if (c.sets === 2 && spare(2)) { shift(c.template, -2, x.freq); x.changes.splice(x.changes.indexOf(c), 1); }
  }
  const adds = rs.flatMap(x => x.changes.filter(c => c.type === 'add').map(c => ({ ...c, freq: x.freq })));
  for (const f of picked) if (f.kind === 'add' && !adds.some(c => c.muscle === f.muscle) && !unplaced.some(u => u.muscle === f.muscle)) unplaced.push({ kind: 'add', why: 'covered', muscle: f.muscle, add: f.add, exercise: null });
  // How much of a muscle's change comes from lifts that were added for something else.
  const spill = m => adds.filter(c => c.muscle !== m && credit(c.template)[m]).map(c => ({ title: c.template.title, sets: c.sets * c.freq * credit(c.template)[m] }));
  if (sameTime) {
    const focus = GOALS[goal]?.focus ?? [], rich = new Set(CORE.filter(m => after[m] >= CUT_FROM && !focus.includes(m)));
    for (const x of rs) {
      if (x.hand) { traded.added += x.changes.filter(c => c.type === 'add').reduce((s, c) => s + c.sets, 0); continue; } // these change every time, so there's no fixed lift to trim
      let owed = x.changes.filter(c => c.type === 'add').reduce((s, c) => s + c.sets, 0);
      traded.added += owed;
      const touched = new Set(x.changes.flatMap(c => [c.template.id, c.from?.id])), left = new Map(), cuts = new Map();
      for (const e of x.list) if (!touched.has(e.exercise_template_id) && byId.has(e.exercise_template_id)) left.set(e.exercise_template_id, (left.get(e.exercise_template_id) ?? 0) + countSets(e));
      while (owed > 0) {
        // Take one set at a time from the longest exercise. Skip it if any main muscle it works would end up under 11.
        const next = [...left].filter(([id, n]) => { const c = credit(byId.get(id)); return n > 1 && Object.entries(c).some(([m, w]) => w === 1 && rich.has(m)) && Object.entries(c).every(([m, w]) => !CORE.includes(m) || after[m] - w * x.freq >= CUT_FLOOR); }).sort((a, b) => b[1] - a[1])[0];
        if (!next) break;
        const t = byId.get(next[0]);
        left.set(t.id, next[1] - 1); cuts.set(t, (cuts.get(t) ?? 0) + 1); shift(t, -1, x.freq); owed--; traded.cut++;
      }
      for (const [t, sets] of cuts) x.changes.push({ type: 'cut', muscle: Object.entries(credit(t)).find(([m, w]) => w === 1 && rich.has(m))[0], template: t, sets });
    }
  }
  for (const x of rs) for (const c of x.changes) c.why = reasons(c, x, measured, after, spill(c.muscle));
  const out = rs.filter(x => x.changes.length);
  return { routines: out.filter(x => !x.hand), days: out.filter(x => x.hand), after, unplaced, traded };
}

// Why this lift, this day and this many sets. `from` says where each part comes from: their log, a study, or our own judgment.
function reasons(c, x, measured, after, spill) {
  const M = measured.muscles[c.muscle], name = low1(nameOf(c.muscle)), now = n1(M.perWeek), then = n1(after[c.muscle]), here = x.hand ? `your ${KIND[x.kind]} days` : 'this routine';
  if (c.type === 'swap') return [{ from: 'call', text: `It's the optional swap you picked above. We put it where you do both lifts together.` }];
  if (c.type === 'cut') return [{ from: 'log', text: `Your ${name} ${gets(name)} ${now} sets a week.` }, { from: 'study', evidence: 'volume', text: 'Sets past about 19 a week still help, just less each.' }, { from: 'call', text: `Trimming here makes room for what we added. We never leave a muscle under ${CUT_FLOOR}.` }];
  const did = M.exercises[c.template.id], extra = spill.reduce((s, v) => s + v.sets, 0), out = [];
  out.push(c.existing ? { from: 'log', text: `You already do ${c.template.title} ${x.hand ? `on ${here}` : 'in this routine'}.` } : did ? { from: 'log', text: `You already do ${c.template.title}, just not ${x.hand ? `on ${here}` : 'in this routine'}.` }
    : { from: 'call', text: `${c.template.title} is a common pick for ${name}. Any lift that mainly trains ${it(name)} works, so use one you like.` });
  const skip = ['abs', 'lower_back'].filter(m => x.direct[m]).map(m => low1(nameOf(m))), all = c.share > 0.995 ? 'all' : pct(c.share); // these don't make a day upper or lower
  if (c.share >= FITS) out.push({ from: 'log', text: `${skip.length ? `Not counting ${list(skip)}, ${all}` : all === 'all' ? 'All' : all} of the sets ${x.hand ? 'on' : 'in'} ${here} are ${c.side} work, so it fits here.` });
  out.push({ from: 'log', text: `Your ${name} ${gets(name)} ${now} sets a week now, and would get about ${then} with this plan.${extra >= 0.5 ? ` About ${n1(extra)} of that is help from ${list([...new Set(spill.map(s => s.title))])}, which we added for something else.` : ''}` });
  out.push({ from: 'study', evidence: 'volume', text: `Growth starts to show up around ${LINES.min}, and sets up to about 10 a week do the most each.` });
  out.push({ from: 'call', text: `${c.sets} sets here is our split. You do ${x.hand ? 'these days' : 'this'} ${often(x.freq)}, so that adds about ${n1(c.sets * x.freq)} a week. We use whole sets, at least 2 at a time, so it can land a bit over or under what the fix asked for. We stop at ${LIFT_CAP} added sets per lift and ${ADD_CAP} per workout.` });
  return out;
}

// Plain sentences for whatever plan() couldn't place, and why.
export function leftovers(unplaced) {
  const why = k => unplaced.filter(u => u.kind === 'add' && u.why === k), sets = us => list(us.map(u => `${u.add} sets a week of ${u.exercise ?? low1(nameOf(u.muscle))}`)), out = [];
  for (const title of new Set(why('idle').map(u => u.routine))) out.push(`Your routine ${title} already trains your ${list(why('idle').filter(u => u.routine === title).map(u => low1(nameOf(u.muscle))))}, but we don't see it in the workouts we counted. Try running it again before you add more.`);
  for (const [side, day] of [[LEGS, 'leg'], [UPPER, 'upper body']]) {
    const us = why('nofit').filter(u => side.includes(u.muscle));
    if (us.length) out.push(`None of the days you've been training have much ${day} work, so we didn't squeeze this in: ${sets(us)}. ${side === LEGS ? 'A leg' : 'An upper body'} day would be a better spot.`);
  }
  if (why('covered').length) out.push(`Your ${list(why('covered').map(u => low1(nameOf(u.muscle))))} already ${why('covered').length > 1 || /s$/.test(nameOf(why('covered')[0].muscle)) ? 'get' : 'gets'} enough help from the lifts we added for other muscles, so there's nothing extra to do.`);
  if (why('full').length) out.push(`Not everything fit, so save this for later: ${sets(why('full'))}. To keep workouts doable, we add at most ${LIFT_CAP} sets per lift and ${ADD_CAP} per workout. Those limits are our call, not from a study.`);
  if (why('none').length) out.push(`We couldn't find a training day to put this on, so add it yourself: ${sets(why('none'))}.`);
  const sw = unplaced.filter(u => u.kind === 'swap');
  if (sw.length) out.push(`We couldn't find where to put this, so do it yourself: ${list(sw.map(u => `swap ${u.from} for ${u.to}`))}.`);
  return out;
}

const int = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null; };
const cleanSet = s => {
  const o = { type: s.type ?? 'normal', weight_kg: s.weight_kg ?? null, reps: s.reps == null ? null : int(s.reps), distance_meters: s.distance_meters == null ? null : int(s.distance_meters), duration_seconds: s.duration_seconds == null ? null : int(s.duration_seconds), custom_metric: s.custom_metric ?? null };
  if (s.rep_range?.start != null || s.rep_range?.end != null) o.rep_range = { ...(s.rep_range.start != null && { start: s.rep_range.start }), ...(s.rep_range.end != null && { end: s.rep_range.end }) };
  return o;
};
// Builds the body for POST /v1/routines. Always a copy: the original routine is never edited.
export function routineCopy({ r, changes }) {
  let exercises = (r.exercises ?? []).filter(e => e?.exercise_template_id).map(e => ({ exercise_template_id: e.exercise_template_id, superset_id: e.supersets_id ?? e.superset_id ?? null, rest_seconds: int(e.rest_seconds), ...(e.notes ? { notes: e.notes } : {}), sets: (e.sets ?? []).filter(Boolean).map(cleanSet) }));
  const of = type => changes.filter(c => (c.type ?? 'add') === type), renamed = new Map();
  // Same spot, sets, rest and superset. The weight and notes belonged to the old lift, so they go.
  for (const c of of('swap')) {
    renamed.set(c.from.id, c.template.id);
    exercises = exercises.map(({ notes, ...e }) => e.exercise_template_id === c.from.id ? { ...e, exercise_template_id: c.template.id, sets: e.sets.map(s => ({ ...s, weight_kg: null })) } : { ...e, ...(notes ? { notes } : {}) });
  }
  for (const c of of('cut')) for (let i = 0; i < c.sets; i++) {
    const at = exercises.filter(e => e.exercise_template_id === c.template.id && countSets(e) > 0).sort((a, b) => countSets(b) - countSets(a))[0];
    if (at) at.sets.splice(at.sets.findLastIndex(s => s.type !== 'warmup'), 1);
  }
  for (const c of of('add')) {
    const id = renamed.get(c.template.id) ?? c.template.id, at = exercises.find(e => e.exercise_template_id === id);
    if (at) { const base = at.sets.filter(s => s.type === 'normal').at(-1) ?? { type: 'normal', weight_kg: null, reps: 12 }; for (let i = 0; i < c.sets; i++) at.sets.push({ ...base }); }
    else exercises.push({ exercise_template_id: id, superset_id: null, rest_seconds: 90, sets: Array.from({ length: c.sets }, () => ({ type: 'normal', weight_kg: null, reps: null, rep_range: { start: 10, end: 15 } })) });
  }
  return { routine: { title: `${r.title ?? 'Routine'} (audit)`, folder_id: r.folder_id ?? null, exercises } };
}
