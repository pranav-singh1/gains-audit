// Going online safely (plan section 7). Real server, fake Hevy.
import test, { after } from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import net from 'node:net'; import { spawn } from 'node:child_process'; import { once } from 'node:events'; import { readFileSync } from 'node:fs';
let n = 0, loads = 0, slow = 40; const posts = [];
const fake = http.createServer(async (q, r) => { const c = []; for await (const x of q) c.push(x); const u = new URL(q.url, 'http://x'), send = o => { r.writeHead(200); r.end(JSON.stringify(o)); };
  if (u.pathname === '/api/token') return send(new URLSearchParams(Buffer.concat(c).toString()).get('code') === 'odd' ? {} : { access_token: 'a' + ++n, refresh_token: 'r', expires_in: 3600, username: 'u' + n });
  if (q.method === 'POST') { posts.push(JSON.parse(Buffer.concat(c).toString())); return send({}); } if (u.pathname === '/v1/workouts') { loads++; await new Promise(z => setTimeout(z, slow)); } send({ page: 1, page_count: 1 }); });
// Every port is picked by the system, so test runs can overlap. ORIGIN is only the public address the server is told it has.
const ORIGIN = 'http://localhost:3000';
await new Promise(z => fake.listen(0, '127.0.0.1', z)); const hevy = `http://127.0.0.1:${fake.address().port}`;
Object.assign(process.env, { HEVY_CLIENT_ID: 'id', HEVY_CLIENT_SECRET: 'shh', HEVY_WEB: hevy, HEVY_API: hevy, PORT: '0', HEVY_REDIRECT_URI: ORIGIN + '/auth/callback', MAX_SESSIONS: '3', TRUST_PROXY: '1' }); delete process.env.HOST;
const { server } = await import('../server.mjs'); if (!server.listening) await new Promise(z => server.once('listening', z));
after(() => { server.close(); server.closeAllConnections(); fake.close(); fake.closeAllConnections(); });
const B = `http://127.0.0.1:${server.address().port}`, get = (p, h = {}, o = {}) => fetch(B + p, { redirect: 'manual', ...o, headers: h }), jar = r => r.headers.getSetCookie().map(c => c.split(';')[0]);
const login = async (ip, code = 'good', extra = '') => { const h = { 'x-forwarded-for': ip }, a = await get('/login', h), st = jar(a)[0], r = await get(`/auth/callback?code=${code}&state=${st.split('=')[1]}`, { ...h, cookie: st + extra }); return { sid: jar(r).find(c => /^sid=./.test(c)), r }; };
const raw = s => new Promise((ok, no) => { const c = net.connect(server.address().port, '127.0.0.1', () => c.end(s)); let b = ''; c.on('data', d => b += d).on('end', () => ok(b)).on('error', no); });

test('only listens on this machine unless HOST says otherwise', () => assert.equal(server.address().address, '127.0.0.1'));
test('healthz answers without a login', async () => { const r = await get('/healthz'); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: true }); });
test('every kind of response carries the security headers', async () => {
  for (const p of ['/', '/app.js', '/privacy.html', '/nope', '/api/me', '/api/data', '/login', '/healthz']) { const r = await get(p, { 'x-forwarded-for': 'h' }), csp = r.headers.get('content-security-policy'); assert.match(csp, /script-src 'self';/, p); assert.match(csp, /frame-ancestors 'none'/); assert.doesNotMatch(csp.match(/script-src[^;]*/)[0], /unsafe|\*/); assert.equal(r.headers.get('x-content-type-options'), 'nosniff'); assert.equal(r.headers.get('referrer-policy'), 'no-referrer'); }
  const csp = (await get('/')).headers.get('content-security-policy'); assert.match(csp, /style-src[^;]*fonts\.googleapis\.com/); assert.match(csp, /font-src https:\/\/fonts\.gstatic\.com/); assert.match(csp, /img-src[^;]*blob:/);
});
test('the pages have no inline scripts, so the policy can stay strict', () => { for (const f of ['index', 'privacy']) { const h = readFileSync(`public/${f}.html`, 'utf8'); assert.doesNotMatch(h, /<script(?![^>]*src=)|\son\w+=|javascript:/i); } });
test('login attempts are limited per address, and others can still sign in', async () => {
  let last; for (let i = 0; i < 41; i++) last = await get('/login', { 'x-forwarded-for': 'spoofed, 9.9.9.9' }); assert.equal(last.status, 429); assert.match(await last.text(), /Too many login/);
  assert.equal((await get('/login', { 'x-forwarded-for': 'different, 9.9.9.9' })).status, 429, 'only the address the proxy added counts'); assert.equal((await get('/login', { 'x-forwarded-for': '8.8.8.8' })).status, 302);
});
test('sessions are capped and the oldest goes first', async () => {
  const s = []; for (let i = 0; i < 4; i++) s.push((await login('1.1.1.' + i)).sid); const on = async c => (await (await get('/api/me', { cookie: c })).json()).connected; assert.deepEqual(await Promise.all(s.map(on)), [false, true, true, true]);
  const again = await login('1.1.1.9', 'good', `; ${s[3]}`); assert.equal(await on(s[3]), false, 'signing in again replaces the old login'); assert.equal(await on(s[1]), true); assert.equal(await on(again.sid), true);
});
test('an odd token answer does not create a login', async () => { const { r, sid } = await login('2.2.2.2', 'odd'); assert.equal(r.status, 502); assert.equal(sid, undefined); });
test('parallel page loads share one trip to Hevy', async () => { const { sid } = await login('3.3.3.3'); loads = 0; const rs = await Promise.all(Array.from({ length: 6 }, () => get('/api/data', { cookie: sid }))); assert.ok(rs.every(r => r.status === 200)); assert.equal(loads, 1); });
test('only the routine is passed on, with its characters intact', async () => {
  const { sid } = await login('4.4.4.4'), title = 'Día 💪'.repeat(9000), r = await get('/api/routines', { cookie: sid, origin: ORIGIN, 'content-type': 'application/json' }, { method: 'POST', body: JSON.stringify({ routines: [{ routine: { title, exercises: [] }, sneaky: 1 }] }) });
  assert.equal(r.status, 200); assert.deepEqual(posts.at(-1), { routine: { title, exercises: [] } });
  for (const body of ['null', '[]', '{"routines":[null]}', '{']) assert.equal((await get('/api/routines', { cookie: sid, origin: ORIGIN, 'content-type': 'application/json' }, { method: 'POST', body })).status, 400, body);
});
test('broken addresses and cookies get a clean answer', async () => {
  assert.equal((await get('/%zz')).status, 404); assert.equal((await get('/%00.html')).status, 404); assert.match(await raw('GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n'), /^HTTP\/1\.1 400/);
  assert.equal((await get('/auth/callback?code=good&state=%C3%A9', { cookie: 'state=ab', 'x-forwarded-for': '5.5.5.5' })).headers.get('location'), '/#login-expired');
});
test('the Docker image leaves secrets out and does not run as root', () => { const d = readFileSync('Dockerfile', 'utf8'); assert.match(readFileSync('.dockerignore', 'utf8'), /^\.env$/m); assert.match(d, /^USER node$/m); assert.doesNotMatch(d, /COPY \. /); });

// These need their own server process, since settings are read at startup and a signal ends it.
const freePort = async () => { const s = net.createServer().listen(0, '127.0.0.1'); await once(s, 'listening'); const { port } = s.address(); s.close(); await once(s, 'close'); return port; };
async function start(t, env = {}) {
  const port = await freePort(), base = `http://127.0.0.1:${port}`, child = spawn(process.execPath, ['server.mjs'], { env: { PATH: process.env.PATH, HEVY_CLIENT_ID: 'id', HEVY_CLIENT_SECRET: 'shh', HEVY_WEB: hevy, HEVY_API: hevy, PORT: String(port), HOST: '127.0.0.1', HEVY_REDIRECT_URI: base + '/auth/callback', TRUST_PROXY: '', CLIENT_IP_HEADER: '', ...env }, stdio: ['ignore', 'pipe', 'inherit'] });
  const exit = once(child, 'exit'); t.after(() => child.kill('SIGKILL'));
  await Promise.race([once(child.stdout, 'data'), exit.then(([c]) => { throw new Error('server quit early: ' + c); })]);
  return { child, exit, port, get: (p, h = {}) => fetch(base + p, { redirect: 'manual', headers: h }) };
}
const spam = async (s, h) => { let r; for (let i = 0; i < 41; i++) r = await s.get('/login', typeof h === 'function' ? h(i) : h); return r.status; };
test('CLIENT_IP_HEADER picks the address for the login limit, ahead of X-Forwarded-For', async t => {
  const s = await start(t, { CLIENT_IP_HEADER: 'CF-Connecting-IP', TRUST_PROXY: '1' });
  assert.equal(await spam(s, i => ({ 'cf-connecting-ip': '9.9.9.9', 'x-forwarded-for': '7.7.7.' + i })), 429);
  assert.equal((await s.get('/login', { 'cf-connecting-ip': '2001:db8::1', 'x-forwarded-for': '7.7.7.40' })).status, 302, 'another visitor behind the same proxy is fine');
});
test('a bad or missing CLIENT_IP_HEADER value falls back to the connection address', async t => {
  const s = await start(t, { CLIENT_IP_HEADER: 'x-real-ip', TRUST_PROXY: '1' });
  assert.equal(await spam(s, i => ({ 'x-real-ip': i % 2 ? 'made-up-' + i : `1.2.3.${i}, 5.6.7.8`, 'x-forwarded-for': '7.7.7.' + i })), 429, 'made up values all count as one address');
  assert.equal((await s.get('/login')).status, 429, 'no header counts as that address too'); assert.equal((await s.get('/login', { 'x-real-ip': '8.8.8.8' })).status, 302);
});
for (const sig of ['SIGTERM', 'SIGINT']) test(`${sig} finishes the running request, then exits 0`, async t => {
  const s = await start(t), a = await s.get('/login'), st = jar(a)[0], sid = jar(await s.get(`/auth/callback?code=good&state=${st.split('=')[1]}`, { cookie: st })).find(c => /^sid=./.test(c));
  slow = 600; t.after(() => { slow = 40; }); const before = loads, running = s.get('/api/data', { cookie: sid }).then(async r => [r.status, await r.json()]);
  while (loads === before) await new Promise(z => setTimeout(z, 5));
  const at = Date.now(); s.child.kill(sig); await new Promise(z => setTimeout(z, 200));
  await assert.rejects(new Promise((ok, no) => net.connect(s.port, '127.0.0.1', ok).on('error', no)), /ECONNREFUSED/, 'no new visitors');
  const [status, body] = await running; assert.equal(status, 200); assert.deepEqual(body.workouts, []);
  assert.deepEqual(await s.exit, [0, null]); assert.ok(Date.now() - at < 4000, 'does not wait for the fallback');
});
test('visitors are never told to edit .env', async t => {
  const s = await start(t, { HEVY_CLIENT_ID: '', HEVY_CLIENT_SECRET: '' }), r = await s.get('/login'), msg = await r.text(); assert.equal(r.status, 500); assert.match(msg, /isn't set up on this site/); assert.doesNotMatch(msg, /\.env|HEVY_/);
  assert.doesNotMatch(readFileSync('public/app.js', 'utf8'), /\.env\b/);
});
