// Turns the logged workouts back into something you can look at: each day, and which sets made each muscle's number.
// Pure functions. Counts the same way measure() in engine.js does, and test/log.test.mjs checks that they agree.
import { credit, isWork } from './engine.js';

// Every workout inside the audited window, oldest first.
export function sessions({ workouts, templates, measured }) {
  if (!measured?.window) return [];
  const byId = new Map((templates ?? []).filter(Boolean).map(t => [t.id, t])), { start, end } = measured.window;
  return (workouts ?? []).filter(w => { const t = Date.parse(w?.start_time); return t >= start && t <= end; })
    .map(w => ({ title: w.title || 'Workout', t: Date.parse(w.start_time), routine: w.routine_id ?? null, items: (w.exercises ?? []).filter(Boolean).map(ex => {
      const t = byId.get(ex.exercise_template_id), done = (ex.sets ?? []).filter(isWork), counts = t ? credit(t) : {};
      return { id: ex.exercise_template_id, title: t?.title ?? ex.title ?? 'Unknown exercise', muscle: t?.primary_muscle_group ?? null, done, credit: counts, counted: Object.keys(counts).length > 0 };
    }).filter(x => x.done.length) }))
    .sort((a, b) => a.t - b.t)
    .map((d, i) => ({ ...d, i, sets: d.items.reduce((s, x) => s + (x.counted ? x.done.length : 0), 0) }));
}

// The saved routines and when each was last done. Matches workouts the same way plan() in engine.js does.
export function routineLog(routines, days) {
  return (routines ?? []).filter(Boolean).map(r => {
    const did = days.filter(d => d.routine ? d.routine === r.id : d.title === r.title);
    return { title: r.title ?? 'Routine', exercises: (r.exercises ?? []).filter(Boolean).length, times: did.length, last: did.at(-1)?.t ?? null };
  });
}

// The exercises behind one muscle's weekly number, biggest first, with the days they were done.
export function behind(days, muscle, weeks) {
  const by = new Map();
  for (const d of days) for (const x of d.items) {
    const weight = x.credit[muscle]; if (!weight) continue;
    const e = by.get(x.id) ?? { id: x.id, title: x.title, muscle: x.muscle, weight, sets: 0, days: [] }, last = e.days.at(-1);
    e.sets += x.done.length;
    if (last?.i === d.i) last.sets += x.done.length; else e.days.push({ i: d.i, t: d.t, title: d.title, sets: x.done.length });
    by.set(x.id, e);
  }
  const exercises = [...by.values()].map(e => ({ ...e, perWeek: e.sets * e.weight / weeks })).sort((a, b) => b.perWeek - a.perWeek);
  const sum = w => exercises.filter(e => (e.weight === 1) === w).reduce((s, e) => s + e.sets, 0);
  return { exercises, direct: sum(true), helping: sum(false), perWeek: exercises.reduce((s, e) => s + e.perWeek, 0) };
}

// "185 lb x 6, 6, 5" style. Sets in a row at the same weight share one label.
export function setText(sets, unit = 'kg') {
  const out = [];
  for (const s of sets) {
    const kg = s.weight_kg, w = kg > 0 ? `${unit === 'lb' ? Math.round(kg * 2.20462 * 2) / 2 : Math.round(kg * 100) / 100} ${unit}` : '';
    const n = s.reps > 0 ? String(s.reps) : `${Math.round(s.duration_seconds)} sec`, last = out.at(-1);
    if (last && last.w === w) last.n.push(n); else out.push({ w, n: [n] });
  }
  return out.map(x => x.w ? `${x.w} × ${x.n.join(', ')}` : x.n.join(', ') + (/sec$/.test(x.n.at(-1)) ? '' : ' reps')).join('; ');
}

// Monday to Sunday rows covering the window, in the viewer's own time zone.
export function calendar(days) {
  if (!days.length) return [];
  const day = (d, n = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), first = new Date(days[0].t), last = day(new Date(days.at(-1).t));
  const weeks = [];
  for (let d = day(first, -((first.getDay() + 6) % 7)); d <= last;) {
    const row = [];
    for (let i = 0; i < 7; i++, d = day(d, 1)) row.push({ date: d, workouts: days.filter(x => day(new Date(x.t)).getTime() === d.getTime()) });
    weeks.push(row);
  }
  return weeks;
}
