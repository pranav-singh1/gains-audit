// Strength trends per lift, from weight and reps. This is about strength, not muscle size.
import { movement } from './movements.js';
import { credit, isWork } from './engine.js';

const DAY = 864e5, WINDOW = 56, MIN_SESSIONS = 4, MIN_DAYS = 14, MAX_REPS = 12, CLEAR = 0.025;
// Weight on these is assistance, or leaves out body weight, so it can't be turned into a strength number.
const NO_LOAD = /assisted|weighted|bodyweight|band|suspension|pull[- ]?up|chin[- ]?up|push[- ]?up|\bdips?\b/i;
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
  const lifts = [], muscles = {};
  for (const [id, s] of series) {
    const r = trendOf(s), tpl = byId.get(id);
    if (r.trend !== 'none') lifts.push({ id, title: tpl.title, muscle: Object.entries(credit(tpl)).find(([, w]) => w === 1)?.[0] ?? null, ...r });
  }
  for (const m of new Set(lifts.map(l => l.muscle).filter(Boolean))) {
    const ts = lifts.filter(l => l.muscle === m).map(l => l.trend), up = ts.filter(x => x === 'up').length;
    muscles[m] = up > ts.length / 2 && !ts.includes('down') ? 'up' : ts.every(x => x === 'flat') ? 'flat' : ts.every(x => x === 'down') ? 'down' : 'unclear';
  }
  const order = { up: 0, flat: 1, down: 2, unclear: 3 };
  return { lifts: lifts.sort((a, b) => order[a.trend] - order[b.trend] || b.sessions - a.sessions), muscles };
}
