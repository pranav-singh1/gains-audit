// A made-up lifter in the same shape the Hevy API returns. Loves chest, skips side delts and calves, never does incline. Has one custom lift the app can't place.
const T = [
  ['bench', 'Bench Press (Barbell)', 'chest', ['triceps', 'shoulders']], ['dbench', 'Bench Press (Dumbbell)', 'chest', ['triceps', 'shoulders']], ['incdb', 'Incline Bench Press (Dumbbell)', 'chest', ['triceps', 'shoulders']], ['incbb', 'Incline Bench Press (Barbell)', 'chest', ['triceps', 'shoulders']],
  ['fly', 'Chest Fly (Machine)', 'chest', []], ['cpress', 'Chest Press (Machine)', 'chest', ['triceps', 'shoulders']], ['pulldown', 'Lat Pulldown (Cable)', 'lats', ['biceps', 'upper_back']], ['pullup', 'Pull Up', 'lats', ['biceps', 'upper_back']],
  ['row', 'Seated Cable Row - V Grip (Cable)', 'upper_back', ['lats', 'biceps']], ['ohp', 'Shoulder Press (Dumbbell)', 'shoulders', ['triceps']], ['lat', 'Lateral Raise (Dumbbell)', 'shoulders', []], ['face', 'Face Pull', 'shoulders', ['upper_back', 'traps']],
  ['push', 'Triceps Pushdown', 'triceps', []], ['ohext', 'Overhead Triceps Extension (Cable)', 'triceps', []], ['curl', 'Bicep Curl (Dumbbell)', 'biceps', ['forearms']], ['hammer', 'Hammer Curl (Dumbbell)', 'biceps', ['forearms']],
  ['squat', 'Squat (Barbell)', 'quadriceps', ['glutes', 'hamstrings']], ['press', 'Leg Press (Machine)', 'quadriceps', ['glutes', 'hamstrings']], ['ext', 'Leg Extension (Machine)', 'quadriceps', []], ['rdl', 'Romanian Deadlift (Barbell)', 'hamstrings', ['glutes', 'lower_back']],
  ['lcurl', 'Lying Leg Curl (Machine)', 'hamstrings', []], ['scurl', 'Seated Leg Curl (Machine)', 'hamstrings', []], ['thrust', 'Hip Thrust (Barbell)', 'glutes', ['hamstrings']], ['calf', 'Standing Calf Raise (Machine)', 'calves', []],
  ['egypt', 'Egyptian Cable Raise', 'shoulders', []],
];
export const templates = T.map(([id, title, p, s]) => ({ id: 'demo-' + id, title, type: 'weight_reps', primary_muscle_group: p, secondary_muscle_groups: s, is_custom: id === 'egypt' }));
// [exercise, sets, kg, reps, kg added per week]
const PLAN = {
  'Upper A': [['bench', 4, 84, 6, 1.25], ['dbench', 3, 34, 9], ['fly', 4, 61, 12, 1.25], ['pulldown', 3, 66, 10, 1.25], ['row', 3, 64, 10], ['ohp', 2, 24, 9], ['egypt', 3, 7, 14], ['curl', 3, 16, 11]],
  'Lower A': [['squat', 4, 111, 6], ['rdl', 3, 93, 9], ['ext', 3, 61, 12], ['lcurl', 3, 43, 12]],
  'Upper B': [['cpress', 4, 70, 10, 1.25], ['fly', 5, 61, 12, 1.25], ['pullup', 3, 0, 8], ['row', 3, 64, 11], ['face', 4, 23, 15], ['ohp', 2, 24, 9], ['hammer', 3, 18, 10]],
  'Lower B': [['press', 4, 184, 11], ['thrust', 3, 102, 9], ['ext', 2, 61, 14], ['lcurl', 3, 43, 12]],
};
const names = Object.keys(PLAN), rid = n => 'demo-r-' + n.replace(' ', '');
const full = id => templates.find(t => t.id === 'demo-' + id);
const sets = (n, kg, reps, k) => [{ index: 0, type: 'warmup', weight_kg: Math.round(kg / 2), reps: 8, rpe: null }, ...Array.from({ length: n }, (_, i) => ({ index: i + 1, type: 'normal', weight_kg: kg, reps: Math.max(4, reps - Math.floor(i / 2) + (k % 2)), rpe: i === n - 1 ? 9 : i % 2 ? 8 : 7.5 }))];
export const routines = names.map(n => ({ id: rid(n), title: n, folder_id: null, exercises: PLAN[n].map(([id, s, kg, reps], i) => ({ index: i, title: full(id).title, rest_seconds: '120', notes: '', exercise_template_id: 'demo-' + id, supersets_id: null, sets: sets(s, kg, reps, 0).map(({ rpe, ...x }) => x) })) }));
export function workouts(now = Date.now()) {
  const out = [];
  for (let w = 0; w < 5; w++) names.forEach((n, d) => {
    if (w === 2 && n === 'Lower B') return; // life happens
    const t = now - (w * 7 + [5.2, 4.2, 2.2, 1.2][d]) * 864e5;
    out.push({ id: `demo-w-${w}-${d}`, title: n, routine_id: rid(n), start_time: new Date(t).toISOString(), end_time: new Date(t + 42e5).toISOString(), exercises: PLAN[n].map(([id, s, kg, reps, step = 0], i) => ({ index: i, title: full(id).title, exercise_template_id: 'demo-' + id, supersets_id: null, sets: sets(s, kg - step * w, reps, step ? 0 : w) })) });
  });
  return out;
}
