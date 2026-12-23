// Shared builders for the new test files.
export const now = Date.parse('2026-12-22T20:00:00Z'), D = 864e5;
export const T = (title, p, s = [], o = {}) => ({ id: title, title, type: 'weight_reps', primary_muscle_group: p, secondary_muscle_groups: s, is_custom: false, ...o });
const press = ['triceps', 'shoulders'];
export const LIB = [T('Bench Press (Barbell)', 'chest', press), T('Bench Press (Dumbbell)', 'chest', press), T('Chest Press (Machine)', 'chest', press), T('Incline Bench Press (Barbell)', 'chest', press), T('Incline Bench Press (Dumbbell)', 'chest', press), T('Incline Bench Press (Smith Machine)', 'chest', press), T('Chest Fly (Machine)', 'chest'),
  T('Triceps Pushdown', 'triceps'), T('Triceps Rope Pushdown', 'triceps'), T('Overhead Triceps Extension (Cable)', 'triceps'), T('Lateral Raise (Dumbbell)', 'shoulders'), T('Shoulder Press (Dumbbell)', 'shoulders', ['triceps']), T('Rear Delt Reverse Fly (Machine)', 'shoulders'),
  T('Pull Up', 'lats', ['biceps', 'upper_back']), T('Lat Pulldown (Cable)', 'lats', ['biceps', 'upper_back']), T('Seated Cable Row - V Grip (Cable)', 'upper_back', ['lats', 'biceps']), T('Bicep Curl (Dumbbell)', 'biceps'),
  T('Lying Leg Curl (Machine)', 'hamstrings'), T('Lying Leg Curl (Cable)', 'hamstrings'), T('Seated Leg Curl (Machine)', 'hamstrings'), T('Romanian Deadlift (Barbell)', 'hamstrings', ['glutes']), T('Squat (Barbell)', 'quadriceps', ['glutes', 'hamstrings']), T('Leg Extension (Machine)', 'quadriceps'), T('Hip Thrust (Barbell)', 'glutes'),
  T('Standing Calf Raise (Machine)', 'calves'), T('Seated Calf Raise', 'calves'), T('Seated Calf Raise (Machine)', 'calves')];
export const S = (n, o = {}) => Array.from({ length: n }, (_, i) => ({ index: i, type: 'normal', weight_kg: 60, reps: 10, ...o }));
export const W = (days, ex, o = {}) => ({ id: 'w' + days, title: o.r ?? 'Day', routine_id: o.r, start_time: new Date(now - days * D).toISOString(), exercises: ex.map(([id, n, so]) => ({ title: id, exercise_template_id: id, sets: S(n, { ...o.set, ...so }) })) });
export const weekly = (days, ex, o) => [0, 7, 14, 21, 28].flatMap(w => days.map(d => W(w + d, ex, o)));
export const R = (id, ex, o = {}) => ({ id, title: id, folder_id: null, exercises: ex.map(([t, n]) => ({ title: t, rest_seconds: '120', notes: '', exercise_template_id: t, supersets_id: null, sets: S(n) })), ...o });
