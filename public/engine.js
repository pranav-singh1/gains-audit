// The audit engine. Pure functions, no DOM, no network. Takes data in Hevy API shape.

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
export const tierOf = x => x < LINES.min ? 'low' : x < LINES.good ? 'best' : x < LINES.more ? 'more' : x < LINES.max ? 'small' : 'tiny';

const DIRECT = { abdominals: 'abs', biceps: 'biceps', triceps: 'triceps', forearms: 'forearms', quadriceps: 'quads', hamstrings: 'hamstrings', calves: 'calves', glutes: 'glutes', lats: 'lats', upper_back: 'upper_back', traps: 'traps', chest: 'chest' };
const REAR = /rear delt|reverse fly|reverse pec|face pull/i;
const SIDE = /lateral raise|side raise|upright row/i;
const PULLS = ['lats', 'upper_back', 'traps'];

// Which muscles one set counts toward: 1 = direct, 0.5 = indirect.
// Hevy has a single "shoulders" group, so delts are split using the exercise name.
export function credit(t) {
  const out = {};
  const add = (m, w) => { if (m) out[m] = Math.max(out[m] ?? 0, w); };
  const p = t.primary_muscle_group, title = t.title ?? '';
  if (p === 'shoulders') {
    if (REAR.test(title)) add('rear_delts', 1);
    else if (SIDE.test(title)) add('side_delts', 1);
    else { add('front_delts', 1); if (/press/i.test(title)) add('side_delts', 0.5); }
  } else {
    add(DIRECT[p], 1);
    if (REAR.test(title)) add('rear_delts', 1); // some libraries file these under upper back
  }
  for (const s of t.secondary_muscle_groups ?? []) {
    if (s === 'shoulders') { if (p !== 'shoulders') add(PULLS.includes(p) ? 'rear_delts' : 'front_delts', 0.5); }
    else add(DIRECT[s], 0.5);
  }
  return out;
}

const DAY = 864e5;
const isWork = s => s.type !== 'warmup' && ((s.reps ?? 0) > 0 || (s.duration_seconds ?? 0) > 0);
export const r1 = x => Math.round(x * 10) / 10;

export function measure({ workouts, templates, now = Date.now() }) {
  const byId = new Map(templates.map(t => [t.id, t]));
  const all = workouts.filter(w => w.start_time).map(w => ({ ...w, t: Date.parse(w.start_time) })).filter(w => w.t <= now + DAY).sort((a, b) => a.t - b.t);
  const blank = () => Object.fromEntries(MUSCLES.map(m => [m.id, { direct: 0, indirect: 0, total: 0, perWeek: 0, sessions: 0, avgSession: 0, exercises: {} }]));
  if (!all.length) return { empty: true, muscles: blank(), workouts: 0, weeks: 0, sets: 0, reps: {}, rpe: {}, unknown: [], window: null, stale: false };
  // Coming back from a break: audit the last 4 weeks they actually trained.
  const last = all.at(-1).t, stale = now - last > 14 * DAY, end = stale ? last + 1 : now, start = end - 28 * DAY;
  const win = all.filter(w => w.t >= start && w.t <= end + DAY);
  const older = all.some(w => w.t < start);
  const weeks = older ? 4 : Math.min(4, Math.max(1, (end - all[0].t) / (7 * DAY)));
  const muscles = blank(), unknown = new Set();
  let sets = 0, repSets = 0, inRange = 0, rpeN = 0, rpeClose = 0;
  for (const w of win) {
    const ses = {};
    for (const ex of w.exercises ?? []) {
      const t = byId.get(ex.exercise_template_id);
      const work = (ex.sets ?? []).filter(isWork);
      if (!work.length) continue;
      if (!t) { unknown.add(ex.title ?? 'Unknown exercise'); continue; }
      const c = credit(t), keys = Object.entries(c);
      if (!keys.length) continue; // cardio, full body, other
      sets += work.length;
      for (const s of work) {
        if (s.reps > 0) { repSets++; if (s.reps >= 5 && s.reps <= 30) inRange++; }
        if (s.rpe != null) { rpeN++; if (s.rpe >= 7) rpeClose++; }
      }
      for (const [m, wt] of keys) {
        const M = muscles[m], n = work.length * wt;
        if (wt === 1) M.direct += n; else M.indirect += n;
        ses[m] = (ses[m] ?? 0) + n;
        const e = M.exercises[t.id] ??= { id: t.id, title: t.title, sets: 0, weight: wt };
        e.sets += work.length;
      }
    }
    for (const [m, n] of Object.entries(ses)) if (n >= 1) { muscles[m].sessions++; muscles[m].avgSession += n; }
  }
  for (const M of Object.values(muscles)) {
    M.avgSession = M.sessions ? M.avgSession / M.sessions : 0;
    M.direct /= weeks; M.indirect /= weeks; M.sessions /= weeks;
    M.perWeek = M.direct + M.indirect; M.total = M.perWeek;
  }
  return { empty: false, muscles, workouts: win.length, weeks, sets, stale, window: { start: win[0]?.t ?? start, end: win.at(-1)?.t ?? end }, unknown: [...unknown],
    reps: { sets: repSets, share: repSets ? inRange / repSets : null }, rpe: { sets: rpeN, logged: sets ? rpeN / sets : 0, close: rpeN ? rpeClose / rpeN : null } };
}

const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const low1 = s => s.charAt(0).toLowerCase() + s.slice(1);
const n1 = x => String(r1(x));

export function audit(input) {
  const m = measure(input), focus = GOALS[input.goal ?? 'balanced']?.focus ?? [];
  if (m.empty) return { measure: m, fix: [], tips: [], relax: [] };
  const fix = [], tips = [], relax = [], M = m.muscles, core = MUSCLES.filter(x => x.core);
  for (const { id, name } of core) {
    const x = M[id].perWeek, f = focus.includes(id);
    if (x < LINES.min) {
      const add = f ? Math.min(6, Math.ceil(11 - x)) : Math.ceil(6 - x);
      fix.push({ id: 'low-' + id, kind: 'add', muscle: id, add, rank: 30 + (LINES.min - x) + (f ? 5 : 0), title: x < 0.05 ? `You're not training ${low1(name)}` : `${name} ${/s$/.test(name) ? 'get' : 'gets'} about ${n1(x)} ${r1(x) === 1 ? 'set' : 'sets'} a week`,
        why: `Around 4 a week is where studies start picking up growth. Adding about ${add} puts you ${f ? 'on track for a focus muscle' : 'in the range where each set does the most'}.`, payoff: 'Big', evidence: 'volume', sure: 'Strong' });
    } else if (f && x < LINES.good) {
      const add = Math.min(6, Math.ceil(11 - x));
      fix.push({ id: 'focus-' + id, kind: 'add', muscle: id, add, rank: 20 + (11 - x) / 10, title: `${name} could use more, since they're your focus`.replace(/^(.*[^s]) could use more, since they're/, '$1 could use more, since it\'s'),
        why: `You're at ${n1(x)} a week, which already works. Adding about ${add} should grow ${/s$/.test(name) ? 'them' : 'it'} a bit more, just with less return per set.`, payoff: 'Medium', evidence: 'volume', sure: 'Strong' });
    } else if (x >= LINES.more && !f) {
      fix.push({ id: 'trim-' + id, kind: 'trim', muscle: id, rank: 8, title: `${name} ${/s$/.test(name) ? 'get' : 'gets'} ${n1(x)} sets a week`,
        why: `Extra sets still help up here, just less each. Cutting about ${Math.round(x - 14)} would save time or free up room for something you're missing.`, payoff: 'Saves time', evidence: 'volume', sure: 'Decent' });
    }
    if (M[id].avgSession > SESSION_CAP) fix.push({ id: 'split-' + id, kind: 'split', muscle: id, rank: 12, title: `Split ${low1(name)} across more days`,
      why: `You average ${n1(M[id].avgSession)} sets in one session. Past about 11, more sets that day stop showing a clear benefit.`, payoff: 'Medium', evidence: 'session', sure: 'Decent' });
  }
  if (m.rpe.logged >= 0.3 && m.rpe.close < 0.6) fix.push({ id: 'effort', kind: 'effort', rank: 18, title: 'Push more of your sets closer to failure',
    why: `Only ${Math.round(m.rpe.close * 100)}% of the sets you rated were RPE 7 or higher. Growth goes up as you get closer to failure, and stopping 1 to 3 reps short is close enough.`, payoff: 'Medium', evidence: 'failure', sure: 'Decent' });

  const does = (mus, re) => Object.values(M[mus].exercises).some(e => e.weight === 1 && re.test(e.title));
  if (does('hamstrings', /(lying|prone).*curl/i) && !does('hamstrings', /seated.*curl/i)) tips.push({ id: 'swap-ham', title: 'Try seated leg curls instead of lying', why: 'One 12 week study saw more hamstring growth seated (14% vs 9%).', evidence: 'legcurl', sure: 'Weak', move: 'seatedcurl' });
  if (does('triceps', /pushdown/i) && !does('triceps', /overhead|skull|french/i)) tips.push({ id: 'swap-tri', title: 'Swap some pushdowns for overhead extensions', why: 'Working overhead grew the triceps more than arms at the sides (20% vs 14%) in one study.', evidence: 'overhead', sure: 'Weak', move: 'overhead' });
  if (does('calves', /seated/i) && !does('calves', /standing|leg press|donkey/i)) tips.push({ id: 'swap-calf', title: 'Do calf raises standing, not seated', why: 'The big calf muscle barely grew from seated raises in one small study of beginners.', evidence: 'calf', sure: 'Weak', move: 'calf' });

  const flagged = new Set(fix.map(f => f.muscle)), ok = core.filter(c => !flagged.has(c.id) && M[c.id].perWeek >= LINES.min).map(c => c.name);
  if (ok.length) relax.push({ id: 'ok', title: `${ok.length} ${ok.length === 1 ? 'muscle is' : 'muscles are'} already covered`, why: `${list(ok.map((s, i) => i ? low1(s) : s))}. You could add sets, but you don't need to.`, evidence: 'volume', sure: 'Strong' });
  const once = core.filter(c => M[c.id].sessions > 0.4 && M[c.id].sessions < 1.4 && M[c.id].perWeek >= LINES.min && M[c.id].avgSession <= SESSION_CAP).map(c => low1(c.name));
  relax.push({ id: 'freq', title: once.length ? `Training ${list(once.slice(0, 3))} once a week` : 'Whether to train each muscle 2 or 3 times a week', why: 'With the same weekly sets, 1 to 3 days per muscle come out about even for size. Pick what fits your schedule.', evidence: 'frequency', sure: 'Decent' });
  if (m.reps.share >= 0.8) relax.push({ id: 'reps', title: 'Finding the perfect rep range', why: `${Math.round(m.reps.share * 100)}% of your sets are between 5 and 30 reps. Anywhere in there builds similar size if the set is hard.`, evidence: 'reps', sure: 'Strong' });
  if (m.rpe.logged >= 0.3 && m.rpe.close >= 0.6) relax.push({ id: 'fail', title: 'Going to failure every set', why: `${Math.round(m.rpe.close * 100)}% of the sets you rated were RPE 7 or higher. That's close enough to grow.`, evidence: 'failure', sure: 'Decent' });
  relax.push({ id: 'partials', title: 'Lengthened partials', why: 'In trained lifters they grew arms about the same as full reps. Do them if you like them.', evidence: 'partials', sure: 'Decent' });
  fix.sort((a, b) => b.rank - a.rank);
  return { measure: m, fix, tips, relax };
}

// Turning picked fixes into routine changes.
const DEFAULTS = {
  chest: /^(chest fly|cable fly|bench press \(dumbbell)/i, lats: /^lat pulldown \(cable\)/i, upper_back: /^(seated cable row|seated row)/i, side_delts: /^(single arm )?lateral raise \((dumbbell|cable)\)/i, rear_delts: /^(rear delt reverse fly|face pull)/i,
  biceps: /^bicep curl \((dumbbell|cable)\)/i, triceps: /^(overhead triceps? extension|triceps? extension) \(cable\)/i, quads: /^leg extension/i, hamstrings: /^seated leg curl/i, glutes: /^hip thrust/i, calves: /^(standing calf raise|calf press|calf extension)/i,
};
const UPPER = ['chest', 'lats', 'upper_back', 'side_delts', 'rear_delts', 'front_delts', 'biceps', 'triceps', 'traps', 'forearms'];

export function pickExercise(muscle, measured, templates) {
  const used = Object.values(measured.muscles[muscle].exercises).filter(e => e.weight === 1).sort((a, b) => b.sets - a.sets)[0];
  return templates.find(t => t.id === used?.id) ?? templates.find(t => DEFAULTS[muscle]?.test(t.title) && credit(t)[muscle] === 1)
    ?? templates.find(t => !t.is_custom && credit(t)[muscle] === 1) ?? null;
}

export function plan({ picked, routines, templates, workouts, measured }) {
  const byId = new Map(templates.map(t => [t.id, t])), { window: win, weeks } = measured;
  const recent = workouts.filter(w => { const t = Date.parse(w.start_time); return t >= win.start && t <= win.end; });
  const rs = routines.map(r => {
    const freq = recent.filter(w => w.routine_id ? w.routine_id === r.id : w.title === r.title).length / weeks, vol = {};
    for (const e of r.exercises ?? []) for (const [m, w] of Object.entries(credit(byId.get(e.exercise_template_id) ?? {}))) vol[m] = (vol[m] ?? 0) + w * (e.sets ?? []).filter(s => s.type !== 'warmup').length;
    return { r, freq, vol, changes: [] };
  }).filter(x => x.freq >= 0.25);
  const after = Object.fromEntries(MUSCLES.map(m => [m.id, measured.muscles[m.id].perWeek])), unplaced = [];
  for (const f of picked) {
    const ex = pickExercise(f.muscle, measured, templates);
    if (!ex || !rs.length) { unplaced.push({ muscle: f.muscle, add: f.add, exercise: ex?.title ?? null }); continue; }
    const c = credit(ex), side = UPPER.includes(f.muscle);
    const fit = x => (x.r.exercises.some(e => e.exercise_template_id === ex.id) ? 100 : 0) + Object.entries(x.vol).reduce((s, [m, v]) => s + (UPPER.includes(m) === side ? v : -v), 0) - 4 * x.changes.length;
    const use = [...rs].sort((a, b) => fit(b) - fit(a)).slice(0, f.add <= 3 ? 1 : 2);
    const total = use.reduce((s, x) => s + x.freq, 0), each = Math.min(4, Math.max(2, Math.round(f.add / total)));
    for (const x of use) {
      x.changes.push({ muscle: f.muscle, template: ex, sets: each, existing: x.r.exercises.some(e => e.exercise_template_id === ex.id) });
      for (const [m, w] of Object.entries(c)) after[m] += each * w * x.freq;
    }
  }
  return { routines: rs.filter(x => x.changes.length), after, unplaced };
}

const int = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null; };
const cleanSet = s => {
  const o = { type: s.type ?? 'normal', weight_kg: s.weight_kg ?? null, reps: s.reps == null ? null : int(s.reps), distance_meters: s.distance_meters == null ? null : int(s.distance_meters), duration_seconds: s.duration_seconds == null ? null : int(s.duration_seconds), custom_metric: s.custom_metric ?? null };
  if (s.rep_range?.start != null || s.rep_range?.end != null) o.rep_range = { ...(s.rep_range.start != null && { start: s.rep_range.start }), ...(s.rep_range.end != null && { end: s.rep_range.end }) };
  return o;
};
// Builds the body for POST /v1/routines. Always a copy: the original routine is never edited.
export function routineCopy({ r, changes }) {
  const exercises = (r.exercises ?? []).map(e => ({ exercise_template_id: e.exercise_template_id, superset_id: e.supersets_id ?? e.superset_id ?? null, rest_seconds: int(e.rest_seconds), ...(e.notes ? { notes: e.notes } : {}), sets: (e.sets ?? []).map(cleanSet) }));
  for (const c of changes) {
    const at = exercises.find(e => e.exercise_template_id === c.template.id);
    if (at) { const base = at.sets.filter(s => s.type === 'normal').at(-1) ?? { type: 'normal', weight_kg: null, reps: 12 }; for (let i = 0; i < c.sets; i++) at.sets.push({ ...base }); }
    else exercises.push({ exercise_template_id: c.template.id, superset_id: null, rest_seconds: 90, sets: Array.from({ length: c.sets }, () => ({ type: 'normal', weight_kg: null, reps: null, rep_range: { start: 10, end: 15 } })) });
  }
  return { routine: { title: `${r.title} (audit)`, folder_id: r.folder_id ?? null, exercises } };
}
