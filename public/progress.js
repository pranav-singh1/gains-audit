// Strength trends per lift, from weight and reps. This is about strength, not muscle size.
import { movement } from './movements.js';
import { credit, isWork } from './engine.js';

const DAY = 864e5, WINDOW = 56, MIN_SESSIONS = 4, MIN_DAYS = 14, MAX_REPS = 12, CLEAR = 0.025;
// Weight on these is assistance, or leaves out body weight, so it can't be turned into a strength number.
const NO_LOAD = /assisted|weighted|bodyweight|band|suspension|pull[- ]?up|chin[- ]?up|push[- ]?up|\bdips?\b/i;
// Free weights weigh the same at every gym. The number on a machine, cable or Smith bar doesn't have to mean the same load on another one.
const FREE = /barbell|dumbbell|kettlebell|goblet|(trap|hex|ez)[- ]?bar/i;
export const varies = title => !FREE.test(title) || /machine|cable|smith/i.test(title);
const JUMP = 0.15; // Our call. A change this big from one session to the next could be a different machine.
// Two sided 90% t values by degrees of freedom.
const T90 = [0, 6.31, 2.92, 2.35, 2.13, 2.02, 1.94, 1.89, 1.86, 1.83, 1.81];

export const e1rm = (kg, reps) => reps === 1 ? kg : kg * (1 + reps / 30); // Epley

// points: [{ t, v }]. Fits a line and only calls a direction when the line clearly beats the bounce.
export function trendOf(points) {
  const n = points.length, days = n ? (points.at(-1).t - points[0].t) / DAY : 0;
  if (n < MIN_SESSIONS || days < MIN_DAYS) return { trend: 'none', sessions: n, days, change: null };
  const xs = points.map(p => (p.t - points[0].t) / DAY), ys = points.map(p => p.v), mean = a => a.reduce((s, x) => s + x, 0) / n;
  const mx = mean(xs), my = mean(ys), sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0), slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / sxx, start = my - slope * mx;
  const se = Math.sqrt(xs.reduce((s, x, i) => s + (ys[i] - start - slope * x) ** 2, 0) / (n - 2) / sxx), wide = (T90[n - 2] ?? 1.75) * se;
  const rel = v => v * days / Math.max(start, 1e-9), change = rel(slope), lo = rel(slope - wide), hi = rel(slope + wide);
  const trend = change >= CLEAR && lo > 0 ? 'up' : change <= -CLEAR && hi < 0 ? 'down' : lo > -0.05 && hi < 0.05 ? 'flat' : 'unclear';
  return { trend, sessions: n, days, change };
}

// True when one big jump makes the whole trend. Take that jump out, and if the direction goes away, we can't tell a new machine from a strength change.
function oneJump(points, trend) {
  const sign = trend === 'up' ? 1 : -1, steps = points.slice(1).map((p, i) => sign * Math.log(p.v / points[i].v)), big = Math.max(...steps), at = steps.indexOf(big) + 1;
  const ratio = points[at].v / points[at - 1].v;
  return Math.abs(ratio - 1) >= JUMP - 1e-9 && trendOf(points.map((p, i) => i < at ? p : { ...p, v: p.v / ratio })).trend !== trend;
}

export function progress({ workouts, templates, end }) {
  const byId = new Map(templates.map(t => [t.id, t])), series = new Map();
  const days = (workouts ?? []).map(w => ({ w, t: Date.parse(w?.start_time) })).filter(x => x.t <= end && x.t > end - WINDOW * DAY).sort((a, b) => a.t - b.t);
  for (const { w, t } of days) {
    const best = new Map();
    for (const ex of w.exercises ?? []) {
      const tpl = byId.get(ex?.exercise_template_id);
      if (!tpl || !movement(tpl).known || NO_LOAD.test(tpl.title) || /bodyweight|assisted/.test(tpl.type ?? '')) continue;
      for (const s of ex.sets ?? []) if (isWork(s) && s.weight_kg > 0 && s.reps >= 1 && s.reps <= MAX_REPS) best.set(tpl.id, Math.max(best.get(tpl.id) ?? 0, e1rm(s.weight_kg, s.reps)));
    }
    for (const [id, v] of best) {
      const s = series.get(id) ?? [];
      if (s.length && t - s.at(-1).t > 21 * DAY) s.length = 0; // a long break starts a new line
      s.push({ t, v }); series.set(id, s);
    }
  }
  const lifts = [], muscles = {}, machines = {};
  for (const [id, s] of series) {
    const r = trendOf(s), tpl = byId.get(id);
    const vary = varies(tpl.title), jump = vary && (r.trend === 'up' || r.trend === 'down') && oneJump(s, r.trend);
    if (jump) r.trend = 'unclear';
    if (r.trend !== 'none') lifts.push({ id, title: tpl.title, vary, jump, muscle: Object.entries(credit(tpl)).find(([, w]) => w === 1)?.[0] ?? null, ...r });
  }
  for (const m of new Set(lifts.map(l => l.muscle).filter(Boolean))) {
    const mine = lifts.filter(l => l.muscle === m), ts = mine.map(l => l.trend), up = ts.filter(x => x === 'up').length;
    muscles[m] = up > ts.length / 2 && !ts.includes('down') ? 'up' : ts.every(x => x === 'flat') ? 'flat' : ts.every(x => x === 'down') ? 'down' : 'unclear';
    machines[m] = mine.filter(l => l.trend === 'up').every(l => l.vary); // nothing on free weights backs it up
  }
  const order = { up: 0, flat: 1, down: 2, unclear: 3 };
  return { lifts: lifts.sort((a, b) => order[a.trend] - order[b.trend] || b.sessions - a.sessions), muscles, machines };
}
