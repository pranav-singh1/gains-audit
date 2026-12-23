// The finish line for docs/PLAN.md. Don't edit, skip or delete these. If one looks wrong, explain why in docs/BLOCKED.md.
import test from 'node:test'; import assert from 'node:assert/strict';
const now = Date.parse('2026-12-22T20:00:00Z'), D = 864e5;
const E = () => import('../public/engine.js'), MV = () => import('../public/movements.js'), NU = () => import('../public/nutrition.js'), EV = async () => (await import('../public/evidence.js')).EVIDENCE;
const T = (title, p, s = []) => ({ id: title, title, type: 'weight_reps', primary_muscle_group: p, secondary_muscle_groups: s, is_custom: false });
const press = ['triceps', 'shoulders'];
const LIB = [T('Bench Press (Barbell)', 'chest', press), T('Bench Press (Dumbbell)', 'chest', press), T('Incline Bench Press (Barbell)', 'chest', press), T('Incline Bench Press (Dumbbell)', 'chest', press), T('Chest Fly (Machine)', 'chest'),
  T('Triceps Pushdown', 'triceps'), T('Triceps Rope Pushdown', 'triceps'), T('Overhead Triceps Extension (Cable)', 'triceps'), T('Skullcrusher (Barbell)', 'triceps'), T('Lateral Raise (Dumbbell)', 'shoulders'), T('Lateral Raise (Cable)', 'shoulders'),
  T('Lat Pulldown (Cable)', 'lats', ['biceps', 'upper_back']), T('Seated Cable Row - V Grip (Cable)', 'upper_back', ['lats', 'biceps']), T('Lying Leg Curl (Machine)', 'hamstrings'), T('Seated Leg Curl (Machine)', 'hamstrings'), T('Romanian Deadlift (Barbell)', 'hamstrings', ['glutes']),
  T('Squat (Barbell)', 'quadriceps', ['glutes', 'hamstrings']), T('Leg Extension (Machine)', 'quadriceps'), T('Standing Calf Raise (Machine)', 'calves'), T('Seated Calf Raise', 'calves')];
const lib = t => LIB.find(x => x.title === t), odd = (n) => ({ ...T(n, 'chest', press), is_custom: true });
const S = (n, o = {}) => Array.from({ length: n }, (_, i) => ({ index: i, type: 'normal', weight_kg: 60, reps: 10, ...o }));
const W = (days, ex, o = {}) => ({ id: 'w' + days, title: o.r ?? 'Day', routine_id: o.r, start_time: new Date(now - days * D).toISOString(), exercises: ex.map(([id, n]) => ({ title: id, exercise_template_id: id, sets: S(n, o.set) })) });
const weekly = (days, ex, o) => [0, 7, 14, 21, 28].flatMap(w => days.map(d => W(w + d, ex, o)));
const run = async (workouts, templates = LIB, extra = {}) => (await E()).audit({ workouts, templates, now, ...extra });

test('movement: near twins share a key', async () => {
  const { movement } = await MV();
  for (const [a, b] of [['Bench Press (Barbell)', 'Bench Press (Dumbbell)'], ['Incline Bench Press (Barbell)', 'Incline Bench Press (Dumbbell)'], ['Triceps Pushdown', 'Triceps Rope Pushdown'], ['Lateral Raise (Dumbbell)', 'Lateral Raise (Cable)']])
    assert.equal(movement(lib(a)).key, movement(lib(b)).key, `${a} / ${b}`);
});
test('movement: different angles and jobs are not twins', async () => {
  const { movement } = await MV();
  for (const [a, b] of [['Bench Press (Barbell)', 'Incline Bench Press (Barbell)'], ['Bench Press (Dumbbell)', 'Chest Fly (Machine)'], ['Triceps Pushdown', 'Overhead Triceps Extension (Cable)'], ['Lat Pulldown (Cable)', 'Seated Cable Row - V Grip (Cable)'], ['Lying Leg Curl (Machine)', 'Seated Leg Curl (Machine)'], ['Seated Leg Curl (Machine)', 'Romanian Deadlift (Barbell)'], ['Squat (Barbell)', 'Leg Extension (Machine)'], ['Standing Calf Raise (Machine)', 'Seated Calf Raise']])
    assert.notEqual(movement(lib(a)).key, movement(lib(b)).key, `${a} / ${b}`);
});
test('movement: every library exercise is known, a mystery custom one is not', async () => {
  const { movement } = await MV();
  for (const t of LIB) assert.equal(movement(t).known, true, t.title);
  assert.equal(movement(odd('Gym Special 3000')).known, false);
});
test('movement: triceps long head comes from extensions, not pressing', async () => {
  const { movement } = await MV();
  assert.ok(movement(lib('Overhead Triceps Extension (Cable)')).regions.includes('triceps_long')); assert.ok(!movement(lib('Bench Press (Barbell)')).regions.includes('triceps_long'));
});
test('overlap: flat barbell + flat dumbbell in one session with no incline offers a swap to incline', async () => {
  const a = await run(weekly([1], [['Bench Press (Barbell)', 3], ['Bench Press (Dumbbell)', 3]])), o = a.overlap.find(x => x.muscle === 'chest'), { movement } = await MV();
  assert.ok(o?.swap); assert.equal(o.exercises.length, 2); assert.ok(o.exercises.includes(o.swap.from)); assert.equal(movement(lib(o.swap.to)).key, movement(lib('Incline Bench Press (Barbell)')).key);
  assert.ok(!a.fix.some(f => /overlap/.test(f.id)), 'overlap is optional, never a "worth fixing" item'); assert.equal(a.measure.muscles.chest.perWeek, 6, 'overlapping sets still count in full');
  assert.doesNotMatch(o.title + o.why, /wast|useless|junk/i);
});
test('overlap: with incline already covered, it is a "stop stressing" item with no swap', async () => {
  const a = await run([...weekly([1], [['Bench Press (Barbell)', 3], ['Bench Press (Dumbbell)', 3]]), ...weekly([4], [['Incline Bench Press (Dumbbell)', 3]])]);
  assert.ok(!a.overlap.some(x => x.swap)); assert.ok(a.relax.some(x => x.id.startsWith('overlap')));
});
test('overlap: twins on different days are ignored', async () => {
  const a = await run([...weekly([1], [['Bench Press (Barbell)', 3]]), ...weekly([4], [['Bench Press (Dumbbell)', 3]])]);
  assert.equal(a.overlap.length, 0); assert.ok(!a.relax.some(x => x.id.startsWith('overlap')));
});
test('overlap: unknown exercises are never judged', async () => {
  const x = odd('Gym Special 3000'), y = odd('Gym Special 4000'), a = await run(weekly([1], [[x.id, 3], [y.id, 3]]), [...LIB, x, y]);
  assert.equal(a.overlap.length, 0);
});
test('gap: triceps trained only by pressing points out the long head', async () => {
  const id = 'gap-triceps-long', a = await run(weekly([1, 4], [['Bench Press (Barbell)', 5]])), b = await run(weekly([1, 4], [['Bench Press (Barbell)', 5], ['Overhead Triceps Extension (Cable)', 2]]));
  assert.ok(a.tips.some(t => t.id === id)); assert.ok(!b.tips.some(t => t.id === id));
});
test('swap: the routine copy replaces one exercise and keeps everything else', async () => {
  const { audit, plan, routineCopy } = await E(), ws = weekly([1], [['Bench Press (Barbell)', 3], ['Bench Press (Dumbbell)', 3]], { r: 'Push' });
  const mk = (id, n) => ({ title: id, rest_seconds: '120', notes: '', exercise_template_id: id, supersets_id: null, sets: S(n) }), routines = [{ id: 'Push', title: 'Push', folder_id: 7, exercises: [mk('Bench Press (Barbell)', 3), mk('Bench Press (Dumbbell)', 3), mk('Triceps Pushdown', 2)] }], frozen = JSON.stringify(routines);
  const a = audit({ workouts: ws, templates: LIB, now }), o = a.overlap.find(x => x.swap), p = plan({ picked: [o], routines, templates: LIB, workouts: ws, measured: a.measure }), out = routineCopy(p.routines[0]).routine, ids = out.exercises.map(e => e.exercise_template_id);
  assert.equal(JSON.stringify(routines), frozen); assert.equal(ids.length, 3); assert.ok(ids.includes(o.swap.to)); assert.ok(!ids.includes(o.swap.from)); assert.equal(out.folder_id, 7);
  const at = ids.indexOf(o.swap.to); assert.equal(at, routines[0].exercises.findIndex(e => e.exercise_template_id === o.swap.from)); assert.equal(out.exercises[at].sets.length, 3); assert.ok(out.exercises[at].sets.every(s => s.weight_kg == null), 'a new lift starts with no weight');
});
test('effort: zones follow reps in reserve and never guess', async () => {
  const z = async (rpe, days) => (await run(weekly(days, [['Bench Press (Barbell)', 4]], { set: { rpe } })));
  assert.equal((await z(null, [1])).effort.zone, 'unknown'); assert.equal((await z(6, [1])).effort.zone, 'easy');
  for (const r of [7, 8, 9]) assert.equal((await z(r, [1, 4])).effort.zone, 'good', 'RPE ' + r);
  assert.equal((await z(10, [1])).effort.zone, 'good', 'failure once a week is fine');
  const g = await z(10, [0.5, 2, 4, 6]); assert.equal(g.effort.zone, 'grinding'); assert.ok(g.tips.some(t => t.id === 'ease-off')); assert.ok(!g.fix.some(f => f.id === 'effort'));
});
test('nutrition: protein math is right and nothing hands out calorie targets', async () => {
  const { protein, guide } = await NU(), ev = await EV();
  assert.deepEqual(protein(80), { low: 128, high: 176 });
  for (const g of ['gain', 'maintain', 'lose']) { const x = guide(g); assert.ok(x.text.length > 30); assert.ok(ev[x.evidence], g); assert.doesNotMatch(x.text, /\d[\d,]*\s*(k?cal|calories)/i); }
});
test('every new item links to real evidence and a confidence level', async () => {
  const ev = await EV(), a = await run(weekly([1, 4], [['Bench Press (Barbell)', 4], ['Bench Press (Dumbbell)', 4]], { set: { rpe: 10 } }));
  for (const x of [...a.fix, ...a.tips, ...a.relax, ...a.overlap]) { assert.ok(ev[x.evidence], x.id); assert.ok(['Strong', 'Decent', 'Weak'].includes(x.sure), x.id); assert.ok(x.title && x.why, x.id); }
});
