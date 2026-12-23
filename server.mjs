// Gains Audit: serves the page, signs you in with Hevy, and talks to the Hevy API.
// No dependencies. Tokens live in memory only, so restarting the server forgets everyone.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, realpathSync } from 'node:fs';
import { isIP } from 'node:net';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
if (existsSync(path.join(here, '.env'))) process.loadEnvFile(path.join(here, '.env'));
const { HEVY_CLIENT_ID: ID, HEVY_CLIENT_SECRET: SECRET, HEVY_WEB = 'https://hevy.com', HEVY_API = 'https://api.hevyapp.com' } = process.env;
const PORT = Number(process.env.PORT ?? 3000), HOST = process.env.HOST ?? '127.0.0.1';
// Only set TRUST_PROXY=1 behind a proxy that adds the visitor's address to the end of X-Forwarded-For.
const PROXY = process.env.TRUST_PROXY === '1';
// Or name one header the host always sets itself, like cf-connecting-ip. Visitors must not be able to fake it.
const IP_HEADER = process.env.CLIENT_IP_HEADER?.trim().toLowerCase();
const REDIRECT = process.env.HEVY_REDIRECT_URI ?? `http://localhost:${PORT}/auth/callback`;
const ORIGIN = new URL(REDIRECT).origin, SECURE = ORIGIN.startsWith('https:') ? '; Secure' : '';
const sessions = new Map(), MAX_AGE = 12 * 36e5, MAX_SESSIONS = Number(process.env.MAX_SESSIONS) || 1000;
const tries = new Map(), TRY_WINDOW = 10 * 6e4, MAX_TRIES = 40, MAX_TRACKED = 5000; // a login is 2 tries: the start and the return
const HEADERS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'same-origin',
  ...(SECURE && { 'Strict-Transport-Security': 'max-age=15552000' }),
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

const cookies = req => Object.fromEntries((req.headers.cookie ?? '').split(';').map(c => c.trim().split('=')).filter(c => c.length === 2));
const cookie = (k, v, age) => `${k}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${SECURE}`;
const json = (res, code, body, headers = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers }); res.end(JSON.stringify(body)); };
const go = (res, to, set = []) => { res.writeHead(302, { Location: to, 'Set-Cookie': set, 'Cache-Control': 'no-store' }); res.end(); };
const same = (a, b) => { const x = Buffer.from(a ?? ''), y = Buffer.from(b ?? ''); return x.length > 0 && x.length === y.length && timingSafeEqual(x, y); };
class Fail extends Error { constructor(code, msg) { super(msg); this.code = code; } }

// Counts login steps per address. Map keeps insertion order, so the front is always the oldest.
function address(req) {
  const socket = req.socket.remoteAddress || 'unknown';
  if (IP_HEADER) { const ip = String(req.headers[IP_HEADER] ?? '').trim(); return isIP(ip) ? ip : socket; }
  return (PROXY && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || socket;
}
function limitLogin(req) {
  const now = Date.now(), who = address(req).slice(0, 64);
  if (now - (tries.get(who)?.since ?? 0) > TRY_WINDOW) tries.delete(who);
  const t = tries.get(who) ?? { since: now, n: 0 };
  if (++t.n > MAX_TRIES) throw new Fail(429, 'Too many login attempts. Wait 10 minutes and try again.');
  tries.set(who, t);
  if (tries.size > MAX_TRACKED) tries.delete(tries.keys().next().value);
}
function addSession(sid, s) {
  while (sessions.size >= MAX_SESSIONS) sessions.delete(sessions.keys().next().value);
  sessions.set(sid, s);
}

// Clears old logins and addresses even when nobody is visiting.
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of tries) if (now - v.since > TRY_WINDOW) tries.delete(k);
  for (const [k, v] of sessions) if (now - v.born > MAX_AGE) sessions.delete(k);
}, 6e4).unref();

async function token(params) {
  const r = await fetch(`${HEVY_WEB}/api/token`, { method: 'POST', body: new URLSearchParams({ ...params, client_id: ID, client_secret: SECRET }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) {
    console.error(`Hevy turned down a login (${r.status}). If this keeps happening, check HEVY_CLIENT_ID and HEVY_CLIENT_SECRET in .env or your host's settings.`);
    throw new Fail(401, `Hevy turned down the login (${r.status}). Try connecting again.`);
  }
  return r.json();
}
// Refresh tokens work once, so two requests must never refresh at the same time.
async function access(s, force) {
  if (!force && Date.now() < s.expires - 60000) return s.access;
  s.refreshing ??= token({ grant_type: 'refresh_token', refresh_token: s.refresh }).then(t => keep(s, t)).finally(() => { s.refreshing = null; });
  await s.refreshing;
  return s.access;
}
const keep = (s, t) => Object.assign(s, { access: t.access_token, refresh: t.refresh_token ?? s.refresh, expires: Date.now() + (t.expires_in ?? 3600) * 1000 });

async function hevy(s, route, opt = {}, retry = true) {
  const r = await fetch(HEVY_API + route, { ...opt, headers: { Authorization: `Bearer ${await access(s)}`, ...(opt.body && { 'Content-Type': 'application/json' }) }, signal: AbortSignal.timeout(20000) });
  if (r.status === 401 && retry) { await access(s, true); return hevy(s, route, opt, false); }
  if (r.status === 429) throw new Fail(429, 'Hevy is rate limiting us. Wait 5 minutes and try again.');
  if (r.status === 401 || r.status === 403) throw new Fail(r.status, 'Hevy said no. Check that your app has the read-workout, read-exercise and modify-routine scopes, then connect again.');
  const text = await r.text(); let body; try { body = JSON.parse(text); } catch { body = {}; }
  if (!r.ok) throw new Fail(502, `Hevy returned an error (${r.status}${body.error ? `: ${String(body.error).slice(0, 200)}` : ''}).`);
  return body;
}
// Hevy doesn't document what it answers when a free account is out of routine slots, so cover a plain "no" and any error that mentions a limit.
const refused = e => e.code === 403 || /limit|exceed|upgrade|\bpro\b/i.test(e.code === 429 ? '' : e.message) ? 'Hevy wouldn\'t add another routine. If you\'re on the free plan, you\'re probably at its limit of 4. If you have fewer than 4, disconnect and connect again.' : null;
async function pages(s, route, key, size, stop = () => false) {
  const out = [];
  for (let p = 1; p <= 60; p++) {
    const b = await hevy(s, `${route}?page=${p}&pageSize=${size}`), items = b[key] ?? [];
    out.push(...items);
    if (!items.length || p >= (b.page_count ?? 1) || stop(items)) break;
  }
  return out;
}
async function load(s) {
  // Newest first. Go back 9 weeks from the latest workout: 4 for the audit, 8 for strength trends.
  let newest = null;
  const enough = ws => { const t = ws.map(w => Date.parse(w.start_time)); newest ??= Math.max(...t); return Math.min(...t) < newest - 63 * 864e5; };
  const [workouts, templates, routines] = await Promise.all([pages(s, '/v1/workouts', 'workouts', 10, enough), pages(s, '/v1/exercise_templates', 'exercise_templates', 100), pages(s, '/v1/routines', 'routines', 10)]);
  const pick = t => ({ id: t.id, title: t.title, primary_muscle_group: t.primary_muscle_group, secondary_muscle_groups: t.secondary_muscle_groups, is_custom: t.is_custom });
  return { username: s.username, workouts, templates: templates.map(pick), routines };
}
async function readBody(req) {
  const parts = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 1e6) throw new Fail(413, 'That request is too big.'); parts.push(c); }
  try { return JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw new Fail(400, 'That request was not valid.'); }
}

async function handle(req, res) {
  let url; try { url = new URL(req.url, ORIGIN); } catch { throw new Fail(400, 'That address was not valid.'); }
  const at = `${req.method} ${url.pathname}`, jar = cookies(req);
  let s = sessions.get(jar.sid);
  if (s && Date.now() - s.born > MAX_AGE) { sessions.delete(jar.sid); s = null; }

  if (at === 'GET /healthz') return json(res, 200, { ok: true });
  if (at === 'GET /login') {
    limitLogin(req);
    if (!ID || !SECRET) throw new Fail(500, "Connecting to Hevy isn't set up on this site yet. You can still look around with the sample lifter.");
    const state = randomBytes(24).toString('hex');
    return go(res, `${HEVY_WEB}/oauth/authorize?${new URLSearchParams({ client_id: ID, redirect_uri: REDIRECT, state })}`, [cookie('state', state, 600)]);
  }
  if (at === 'GET /auth/callback') {
    limitLogin(req);
    const clear = cookie('state', '', 0);
    if (url.searchParams.get('error')) return go(res, '/#declined', [clear]);
    if (!same(url.searchParams.get('state'), jar.state)) return go(res, '/#login-expired', [clear]);
    const t = await token({ grant_type: 'authorization_code', code: url.searchParams.get('code') ?? '' }), sid = randomBytes(32).toString('hex');
    if (typeof t.access_token !== 'string') throw new Fail(502, 'Hevy sent back an odd login answer. Try again.');
    sessions.delete(jar.sid); // signing in again replaces the old session
    addSession(sid, keep({ born: Date.now(), username: typeof t.username === 'string' ? t.username.slice(0, 100) : null }, t));
    return go(res, '/', [clear, cookie('sid', sid, MAX_AGE / 1000)]);
  }
  if (at === 'GET /api/me') return json(res, 200, { app: 'gains-audit', connected: !!s, username: s?.username ?? null, configured: !!(ID && SECRET) });
  if (url.pathname.startsWith('/api/')) {
    if (!s) throw new Fail(401, 'Connect your Hevy account first.');
    if (req.method === 'POST' && (req.headers.origin !== ORIGIN || !/^application\/json/.test(req.headers['content-type'] ?? ''))) throw new Fail(403, 'That request came from somewhere else.');
    if (at === 'GET /api/data') { s.loading ??= load(s).finally(() => { s.loading = null; }); return json(res, 200, await s.loading); } // one load at a time per person
    if (at === 'POST /api/logout') { sessions.delete(jar.sid); return json(res, 200, { ok: true }, { 'Set-Cookie': cookie('sid', '', 0) }); }
    if (at === 'POST /api/routines') {
      const routines = (await readBody(req))?.routines;
      if (!Array.isArray(routines) || !routines.length || routines.length > 10 || !routines.every(r => typeof r?.routine?.title === 'string' && Array.isArray(r.routine.exercises))) throw new Fail(400, 'Nothing valid to save.');
      const saved = [];
      // Only ever creates new routines. If one fails, say which ones already made it.
      for (const r of routines) try { await hevy(s, '/v1/routines', { method: 'POST', body: JSON.stringify({ routine: r.routine }) }); saved.push(r.routine.title); } catch (e) { const no = refused(e); return json(res, e.code >= 400 ? e.code : 502, { error: no ?? (e instanceof Fail ? e.message : "Couldn't reach Hevy. Check your connection and try again."), saved, full: !!no }); }
      return json(res, 200, { saved });
    }
    throw new Fail(404, 'Not found.');
  }
  if (req.method !== 'GET') throw new Fail(405, 'Not allowed.');
  let want; try { want = decodeURIComponent(url.pathname); } catch { throw new Fail(404, 'Not found.'); }
  const root = path.join(here, 'public'), file = path.join(root, want === '/' ? 'index.html' : want);
  if (want.includes('\0') || !file.startsWith(root + path.sep) || !TYPES[path.extname(file)] || !existsSync(file)) throw new Fail(404, 'Not found.');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)], 'Cache-Control': 'no-cache' });
  res.end(await readFile(file));
}
export const server = http.createServer({ requestTimeout: 30000, headersTimeout: 15000, maxHeaderSize: 8192 }, (req, res) => {
  for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v);
  handle(req, res).catch(e => {
  if (!(e instanceof Fail)) console.error(e.name, e.message); // never logs tokens
  const msg = e instanceof Fail ? e.message : "Couldn't reach Hevy. Check your connection and try again.";
  if (res.headersSent) return res.end();
  if (req.url.startsWith('/api/')) return json(res, e.code >= 400 && e.code < 600 ? e.code : 502, { error: msg });
  res.writeHead(e.code >= 400 && e.code < 600 ? e.code : 502, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(msg);
  });
});
server.listen(PORT, HOST, () => console.log(`Gains Audit is running at ${ORIGIN}${ID && SECRET ? '' : '\nNo Hevy keys found in .env or the environment yet, so only the sample lifter will work.'}`));

// Hosts stop the app with SIGTERM. Finish what's running, then leave. Skipped when a test imports this file.
function stop() {
  server.close(() => process.exit(0));
  setInterval(() => server.closeIdleConnections(), 100); // kept-alive connections go idle once their request is done
  setTimeout(() => process.exit(0), 8000); // Docker force quits at 10 seconds
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, stop);
