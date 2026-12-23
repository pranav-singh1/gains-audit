// Gains Audit: serves the page, signs you in with Hevy, and talks to the Hevy API.
// No dependencies. Tokens live in memory only, so restarting the server forgets everyone.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
if (existsSync(path.join(here, '.env'))) process.loadEnvFile(path.join(here, '.env'));
const { HEVY_CLIENT_ID: ID, HEVY_CLIENT_SECRET: SECRET, HEVY_WEB = 'https://hevy.com', HEVY_API = 'https://api.hevyapp.com' } = process.env;
const PORT = Number(process.env.PORT ?? 3000);
const REDIRECT = process.env.HEVY_REDIRECT_URI ?? `http://localhost:${PORT}/auth/callback`;
const ORIGIN = new URL(REDIRECT).origin, SECURE = ORIGIN.startsWith('https:') ? '; Secure' : '';
const sessions = new Map(), MAX_AGE = 12 * 36e5;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

const cookies = req => Object.fromEntries((req.headers.cookie ?? '').split(';').map(c => c.trim().split('=')).filter(c => c.length === 2));
const cookie = (k, v, age) => `${k}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${SECURE}`;
const json = (res, code, body, headers = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers }); res.end(JSON.stringify(body)); };
const go = (res, to, set = []) => { res.writeHead(302, { Location: to, 'Set-Cookie': set, 'Cache-Control': 'no-store' }); res.end(); };
const same = (a, b) => a && b && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
class Fail extends Error { constructor(code, msg) { super(msg); this.code = code; } }

async function token(params) {
  const r = await fetch(`${HEVY_WEB}/api/token`, { method: 'POST', body: new URLSearchParams({ ...params, client_id: ID, client_secret: SECRET }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Fail(401, `Hevy turned down the login (${r.status}). Check the client ID and secret in .env.`);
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
  // Newest first. Go back until there are 5 weeks before the latest workout, enough for a full 4 week audit.
  let newest = null;
  const enough = ws => { const t = ws.map(w => Date.parse(w.start_time)); newest ??= Math.max(...t); return Math.min(...t) < newest - 50 * 864e5; };
  const [workouts, templates, routines] = await Promise.all([pages(s, '/v1/workouts', 'workouts', 10, enough), pages(s, '/v1/exercise_templates', 'exercise_templates', 100), pages(s, '/v1/routines', 'routines', 10)]);
  const pick = t => ({ id: t.id, title: t.title, primary_muscle_group: t.primary_muscle_group, secondary_muscle_groups: t.secondary_muscle_groups, is_custom: t.is_custom });
  return { username: s.username, workouts, templates: templates.map(pick), routines };
}
async function readBody(req) {
  let b = ''; for await (const c of req) { b += c; if (b.length > 1e6) throw new Fail(413, 'That request is too big.'); }
  try { return JSON.parse(b); } catch { throw new Fail(400, 'That request was not valid.'); }
}

async function handle(req, res) {
  const url = new URL(req.url, ORIGIN), at = `${req.method} ${url.pathname}`, jar = cookies(req);
  let s = sessions.get(jar.sid);
  if (s && Date.now() - s.born > MAX_AGE) { sessions.delete(jar.sid); s = null; }

  if (at === 'GET /login') {
    if (!ID || !SECRET) throw new Fail(500, 'Add HEVY_CLIENT_ID and HEVY_CLIENT_SECRET to .env, then restart the server.');
    const state = randomBytes(24).toString('hex');
    return go(res, `${HEVY_WEB}/oauth/authorize?${new URLSearchParams({ client_id: ID, redirect_uri: REDIRECT, state })}`, [cookie('state', state, 600)]);
  }
  if (at === 'GET /auth/callback') {
    const clear = cookie('state', '', 0);
    if (url.searchParams.get('error')) return go(res, '/#declined', [clear]);
    if (!same(url.searchParams.get('state'), jar.state)) return go(res, '/#login-expired', [clear]);
    const t = await token({ grant_type: 'authorization_code', code: url.searchParams.get('code') ?? '' }), sid = randomBytes(32).toString('hex');
    sessions.set(sid, keep({ born: Date.now(), username: t.username }, t));
    return go(res, '/', [clear, cookie('sid', sid, MAX_AGE / 1000)]);
  }
  if (at === 'GET /api/me') return json(res, 200, { app: 'gains-audit', connected: !!s, username: s?.username ?? null, configured: !!(ID && SECRET) });
  if (url.pathname.startsWith('/api/')) {
    if (!s) throw new Fail(401, 'Connect your Hevy account first.');
    if (req.method === 'POST' && (req.headers.origin !== ORIGIN || !/^application\/json/.test(req.headers['content-type'] ?? ''))) throw new Fail(403, 'That request came from somewhere else.');
    if (at === 'GET /api/data') return json(res, 200, await load(s));
    if (at === 'POST /api/logout') { sessions.delete(jar.sid); return json(res, 200, { ok: true }, { 'Set-Cookie': cookie('sid', '', 0) }); }
    if (at === 'POST /api/routines') {
      const { routines } = await readBody(req);
      if (!Array.isArray(routines) || !routines.length || routines.length > 10 || !routines.every(r => typeof r?.routine?.title === 'string' && Array.isArray(r.routine.exercises))) throw new Fail(400, 'Nothing valid to save.');
      const saved = [];
      // Only ever creates new routines. If one fails, say which ones already made it.
      for (const r of routines) try { await hevy(s, '/v1/routines', { method: 'POST', body: JSON.stringify(r) }); saved.push(r.routine.title); } catch (e) { return json(res, e.code ?? 502, { error: e.message, saved }); }
      return json(res, 200, { saved });
    }
    throw new Fail(404, 'Not found.');
  }
  if (req.method !== 'GET') throw new Fail(405, 'Not allowed.');
  const root = path.join(here, 'public'), file = path.join(root, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname));
  if (!file.startsWith(root + path.sep) || !TYPES[path.extname(file)] || !existsSync(file)) throw new Fail(404, 'Not found.');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' });
  res.end(await readFile(file));
}
export const server = http.createServer((req, res) => handle(req, res).catch(e => {
  if (!(e instanceof Fail)) console.error(e.name, e.message); // never logs tokens
  const msg = e instanceof Fail ? e.message : "Couldn't reach Hevy. Check your connection and try again.";
  if (res.headersSent) return res.end();
  if (req.url.startsWith('/api/')) return json(res, e.code >= 400 && e.code < 600 ? e.code : 502, { error: msg });
  res.writeHead(e.code >= 400 && e.code < 600 ? e.code : 502, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(msg);
}));
server.listen(PORT, '127.0.0.1', () => console.log(`Gains Audit is running at ${ORIGIN}${ID && SECRET ? '' : '\nNo Hevy keys found in .env yet, so only the sample lifter will work.'}`));
