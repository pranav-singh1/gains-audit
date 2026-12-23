// Runs the real server against a fake Hevy that follows the documented OAuth and API rules.
import test, { after } from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http';
import * as demo from '../public/demo.js';
const H = { code: 'good', live: null, refresh: null, n: 0, refreshes: 0, posts: [], failPost: false, urls: [] };
const issue = () => { H.live = 'a' + ++H.n; H.refresh = 'r' + H.n; return { access_token: H.live, refresh_token: H.refresh, expires_in: 3600, username: 'jane_lifts', user_id: 'u' }; };
const fake = http.createServer(async (q, r) => {
  let b = ''; for await (const c of q) b += c; const u = new URL(q.url, 'http://x'), send = (c, o) => { r.writeHead(c); r.end(JSON.stringify(o)); }; H.urls.push(q.url);
  if (u.pathname === '/api/token') { const p = new URLSearchParams(b); if (p.get('client_secret') !== 'shh') return send(401, {});
    if (p.get('grant_type') === 'authorization_code') return p.get('code') === H.code ? send(200, issue()) : send(400, {});
    H.refreshes++; await new Promise(z => setTimeout(z, 30)); return p.get('refresh_token') === H.refresh ? send(200, issue()) : send(400, {}); }
  if (q.headers.authorization !== 'Bearer ' + H.live) return send(401, {});
  const all = { '/v1/workouts': ['workouts', demo.workouts()], '/v1/exercise_templates': ['exercise_templates', demo.templates], '/v1/routines': ['routines', demo.routines] }[u.pathname];
  if (q.method === 'POST') { if (H.full) return send(H.full, { error: H.full === 403 ? 'no' : 'routine limit exceeded' }); if (H.failPost && H.posts.length === 1) return send(400, { error: 'bad set' }); H.posts.push(JSON.parse(b)); return send(201, {}); }
  const n = +u.searchParams.get('pageSize'), p = +u.searchParams.get('page'), items = [...all[1]].sort((x, y) => (y.start_time ?? '').localeCompare(x.start_time ?? ''));
  if (n > (all[0] === 'exercise_templates' ? 100 : 10)) return send(400, { error: 'pageSize' });
  send(200, { page: p, page_count: Math.ceil(items.length / n), [all[0]]: items.slice((p - 1) * n, p * n) });
});
// Every port is picked by the system, so test runs can overlap. ORIGIN is only the public address the server is told it has.
const ORIGIN = 'http://localhost:3000';
await new Promise(z => fake.listen(0, '127.0.0.1', z)); const hevy = `http://127.0.0.1:${fake.address().port}`;
Object.assign(process.env, { HEVY_CLIENT_ID: 'id', HEVY_CLIENT_SECRET: 'shh', HEVY_WEB: hevy, HEVY_API: hevy, PORT: '0', HEVY_REDIRECT_URI: ORIGIN + '/auth/callback' });
const { server } = await import('../server.mjs'); if (!server.listening) await new Promise(z => server.once('listening', z));
after(() => { server.close(); server.closeAllConnections(); fake.close(); fake.closeAllConnections(); });
const B = `http://127.0.0.1:${server.address().port}`, get = (p, c, o = {}) => fetch(B + p, { redirect: 'manual', ...o, headers: { ...(c && { cookie: c }), ...o.headers } });
const set = r => r.headers.getSetCookie().map(c => c.split(';')[0]);
async function login() { const a = await get('/login'), st = set(a)[0], u = new URL(a.headers.get('location')); const r = await get(`/auth/callback?code=good&state=${u.searchParams.get('state')}`, st); return { sid: set(r).find(c => c.startsWith('sid=')), a: u, r }; }
const post = (p, c, body, h = {}) => get(p, c, { method: 'POST', body: JSON.stringify(body), headers: { origin: ORIGIN, 'content-type': 'application/json', ...h } });

test('login sends the exact redirect and a random state, cookies are HttpOnly', async () => {
  const { sid, a, r } = await login();
  assert.equal(a.searchParams.get('redirect_uri'), 'http://localhost:3000/auth/callback'); assert.ok(a.searchParams.get('state').length > 30); assert.ok(sid);
  assert.ok(r.headers.getSetCookie().every(c => /HttpOnly; SameSite=Lax/.test(c)));
});
test('wrong state is rejected, decline is handled', async () => {
  const r = await get('/auth/callback?code=good&state=nope', 'state=other'); assert.equal(r.headers.get('location'), '/#login-expired'); assert.ok(!set(r).some(c => /^sid=./.test(c)));
  assert.equal((await get('/auth/callback?error=access_denied')).headers.get('location'), '/#declined');
});
test('data loads every page and matches the source', async () => {
  const { sid } = await login(), d = await (await get('/api/data', sid)).json();
  assert.equal(d.workouts.length, demo.workouts().length); assert.equal(d.templates.length, demo.templates.length); assert.equal(d.routines.length, 4); assert.equal(d.username, 'jane_lifts');
  assert.ok(!JSON.stringify(d).includes(H.live));
});
test('expired token: refreshes exactly once even with parallel calls', async () => {
  const { sid } = await login(); H.live = 'revoked'; H.refreshes = 0;
  assert.equal((await get('/api/data', sid)).status, 200); assert.equal(H.refreshes, 1);
});
test('saving posts copies, blocks other sites, reports partial saves', async () => {
  const { sid } = await login(), R = t => ({ routine: { title: t, exercises: [] } });
  assert.equal((await post('/api/routines', sid, { routines: [R('x')] }, { origin: 'http://evil.test' })).status, 403);
  assert.equal((await post('/api/routines', null, { routines: [R('x')] })).status, 401); assert.equal(H.posts.length, 0);
  H.failPost = true; const r = await post('/api/routines', sid, { routines: [R('A'), R('B')] }), b = await r.json();
  assert.equal(r.status, 502); assert.deepEqual(b.saved, ['A']); assert.match(b.error, /bad set/);
});
test('out of routine slots: says so instead of blaming permissions', async () => {
  const { sid } = await login(), body = { routines: [{ routine: { title: 'Z', exercises: [] } }] };
  for (const code of [403, 400]) { H.full = code; const b = await (await post('/api/routines', sid, body)).json(); assert.equal(b.full, true); assert.deepEqual(b.saved, []); assert.match(b.error, /limit of 4/); assert.doesNotMatch(b.error, /scope/); }
  H.full = null;
});
test('logout forgets the session, private files are not served', async () => {
  const { sid } = await login(); await post('/api/logout', sid, {}); assert.equal((await get('/api/data', sid)).status, 401);
  for (const p of ['/.env', '/../server.mjs', '/%2e%2e/server.mjs', '/..%2fserver.mjs', '/..%2f.env']) assert.equal((await get(p)).status, 404, p);
});
