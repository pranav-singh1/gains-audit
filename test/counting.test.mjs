import test, { after } from 'node:test'; import http from 'node:http'; import assert from 'node:assert/strict';
import { credit, measure, audit, breakNote } from '../public/engine.js'; import { movement } from '../public/movements.js';
const now = Date.parse('2026-12-22T20:00:00Z'), D = 864e5;
const T = (title, p, s = []) => ({ id: title, title, primary_muscle_group: p, secondary_muscle_groups: s, is_custom: false });
const S = n => Array.from({ length: n }, () => ({ type: 'normal', reps: 10, weight_kg: 60 })), W = (d, n = 4) => ({ id: 'w' + d, title: 'x', start_time: new Date(now - d * D).toISOString(), exercises: [{ exercise_template_id: 'Bench Press (Barbell)', title: 'x', sets: S(n) }] });
const run = days => measure({ workouts: days.map(d => W(d)), templates: [T('Bench Press (Barbell)', 'chest')], now });

test('delts land in the right place, and the set counter agrees with the movement table', () => {
  const want = { side_delts: ['Lateral Raise (Dumbbell)', 'Lat Raise (Cable)', 'Side Lateral Raise', 'Upright Row (Barbell)', 'Seated Lateral Raise (Machine)'],
    rear_delts: ['Rear Delt Reverse Fly (Machine)', 'Reverse Cable Fly', 'Rear Lateral Raise', 'Bent Over Lateral Raise (Dumbbell)', 'Butterfly Reverse (Machine)', 'Reverse Butterfly', 'Reverse Pec Deck', 'Band Pullaparts', 'Band Pull-Apart', 'Face Pull'],
    front_delts: ['Front Raise (Cable)', 'Arnold Press (Dumbbell)', 'Overhead Press (Barbell)'] };
  for (const [m, titles] of Object.entries(want)) for (const t of titles) { assert.equal(credit(T(t, 'shoulders'))[m], 1, t); assert.equal(movement(T(t, 'shoulders')).key.split(':')[0], m, t); }
  assert.deepEqual(credit(T('Butterfly (Pec Deck)', 'chest')), { chest: 1 }); assert.deepEqual(credit(T('Lat Pulldown (Cable)', 'lats')), { lats: 1 });
});
test('a break does not make someone look undertrained', () => {
  const steady = run([1, 3, 5, 8, 10, 12, 15, 17, 19, 22, 24, 26, 40]), back = run([1, 3, 5, 26, 29, 31]);
  assert.equal(steady.daysOff, 0); assert.equal(steady.weeks, 4); assert.equal(steady.muscles.chest.perWeek, 12);
  assert.equal(back.daysOff, 14); assert.equal(back.weeks, 2); assert.equal(back.muscles.chest.perWeek, 8);
});
test('training once a week, or every 10 days, is not a break', () => { for (const days of [[0.5, 7.5, 14.5, 21.5, 28.5], [2, 12, 22, 32]]) assert.equal(run(days).daysOff, 0); });
test('first week back after a month off is averaged over that week', () => {
  const m = run([1, 3, 5, 40, 42]); assert.ok(m.daysOff >= 14); assert.ok(m.weeks < 2 && m.weeks >= 1); assert.ok(m.muscles.chest.perWeek > 6);
  assert.ok(!audit({ workouts: [1, 3, 5, 40, 42].map(d => W(d)), templates: [T('Bench Press (Barbell)', 'chest')], now }).fix.some(f => f.muscle === 'chest'));
});
test('a rear lat pulldown is a pulldown, not a rear delt fly', () => {
  for (const t of ['Rear Lat Pulldown', 'Rear Lat Pulldown (Cable)', 'Bent Over Lat Pulldown']) { assert.deepEqual(credit(T(t, 'lats')), { lats: 1 }, t); assert.equal(movement(T(t, 'lats')).key, 'lats:vertical-pull', t); }
});
test('any reverse fly is rear delts in both places, a reverse grip fly is still chest', () => {
  for (const t of ['Reverse Incline Dumbbell Fly', 'Incline Reverse Fly', 'Reverse Fly Single Arm (Cable)', 'Reverse Flyes', 'Reverse Machine Fly', 'Fly (Reverse)', 'Pec Deck (Reverse)', 'Bent Over Dumbbell Lateral Raise'])
    for (const p of ['shoulders', 'upper_back']) { assert.equal(credit(T(t, p)).rear_delts, 1, t); assert.equal(movement(T(t, p)).key, 'rear_delts:fly', t); }
  for (const t of ['Reverse Grip Butterfly', 'Reverse Grip Cable Fly']) { assert.deepEqual(credit(T(t, 'chest')), { chest: 1 }, t); assert.equal(movement(T(t, 'chest')).key, 'chest:fly', t); }
});
test('one or two workouts after a long break are averaged over the full 4 weeks', () => {
  for (const [days, perWeek] of [[[3, 40], 1], [[3, 5, 40], 2]]) { const m = run(days); assert.equal(m.daysOff, 0); assert.equal(m.weeks, 4); assert.equal(m.muscles.chest.perWeek, perWeek); }
});
test('more than one long gap is a habit, not a break', () => { for (const days of [[1, 12, 23, 40], [1, 13, 14, 26, 27, 40]]) { const m = run(days); assert.equal(m.daysOff, 0); assert.equal(m.weeks, 4); } });
test('the page message gives the days left out and the days used, and stays quiet with no break', () => {
  assert.equal(breakNote(run([1, 3, 5, 26, 29, 31])), ' You took a break, so we left out about 14 days of it. The weekly numbers come from the other 14 days.');
  for (const days of [[], [3, 40], [1, 3, 5, 8, 10, 12, 15, 17, 19, 22, 24, 26, 40]]) assert.equal(breakNote(run(days)), '');
});
test('loading goes back at least 9 weeks, then stops', async () => {
  const log = Array.from({ length: 80 }, (_, i) => W(i * 2)), asked = [];
  const fake = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), p = +u.searchParams.get('page'); let out = { page_count: 1 };
    if (u.pathname === '/api/token') out = { access_token: 'a', refresh_token: 'r', expires_in: 3600, username: 'jane' };
    if (u.pathname === '/v1/workouts') { asked.push(p); out = { page_count: 8, workouts: log.slice((p - 1) * 10, p * 10) }; }
    q.resume(); r.end(JSON.stringify(out));
  });
  await new Promise(z => fake.listen(0, '127.0.0.1', z)); const hevy = `http://127.0.0.1:${fake.address().port}`;
  Object.assign(process.env, { HEVY_CLIENT_ID: 'id', HEVY_CLIENT_SECRET: 'shh', HEVY_WEB: hevy, HEVY_API: hevy, HOST: '127.0.0.1', PORT: '0', HEVY_REDIRECT_URI: 'http://localhost:4810/auth/callback' });
  const { server } = await import('../server.mjs'); if (!server.listening) await new Promise(z => server.once('listening', z));
  after(() => { for (const s of [server, fake]) { s.close(); s.closeAllConnections(); } });
  const get = (path, cookie = '') => fetch(`http://127.0.0.1:${server.address().port}${path}`, { redirect: 'manual', headers: { cookie } }), jar = r => r.headers.getSetCookie().map(c => c.split(';')[0]);
  const a = await get('/login'), state = new URL(a.headers.get('location')).searchParams.get('state');
  const sid = jar(await get(`/auth/callback?code=x&state=${state}`, jar(a)[0])).find(c => c.startsWith('sid='));
  const { workouts } = await (await get('/api/data', sid)).json(), t = workouts.map(w => Date.parse(w.start_time));
  assert.ok((Math.max(...t) - Math.min(...t)) / D >= 63); assert.deepEqual(asked, [1, 2, 3, 4]);
});
