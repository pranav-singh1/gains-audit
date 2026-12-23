import { MUSCLES, GOALS, LINES, CUT_FROM, audit, plan, routineCopy, tierOf, nameOf, r1 } from './engine.js';
import { EVIDENCE } from './evidence.js';
import { protein as proteinFor, guide, FOOD } from './nutrition.js';
import { cardData, drawCard } from './share.js';
import * as demo from './demo.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get: k => { try { return JSON.parse(localStorage.getItem('gains-' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('gains-' + k, JSON.stringify(v)); } catch {} } };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

let data = { workouts: demo.workouts(), templates: demo.templates, routines: demo.routines };
let live = false, server = null, goal = GOALS[store.get('goal')] ? store.get('goal') : 'balanced', off = new Set(), on = new Set(), same = store.get('same') === true, last = null, current = null, saved = false;

const study = k => { const e = EVIDENCE[k]; return `<details><summary>The study</summary><p><a href="${e.url}" target="_blank" rel="noopener">${esc(e.cite)}</a>. ${esc(e.note)}</p></details>`; };

// Small moving figures for the swaps. Red is the muscle, shown longer when it's stretched.
const limb = (x1, y1, x2, y2, c = 'bone') => `<line class="${c}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
const joint = (x, y, f, t, inner) => `<g class="mv" style="transform-origin:${x}px ${y}px;--f:${f}deg;--t:${t}deg;transform:rotate(${f}deg)">${inner}</g>`;
const head = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="var(--ink)"/>`;
const fig = (cap, svg) => `<figure><svg viewBox="0 0 160 150" role="img" aria-label="${cap}">${svg}</svg><figcaption>${cap}</figcaption></figure>`;
// A two part arm that presses: the upper arm turns at the shoulder, the forearm stays upright.
const pressArm = (x, y, turn, extra = '') => joint(x, y, turn, 0, limb(x, y, x, y - 28) + extra + joint(x, y - 28, -turn, 0, limb(x, y - 28, x, y - 54) + `<circle cx="${x}" cy="${y - 56}" r="7" fill="var(--ink)"/>`));
const lying = arm => limb(22, 104, 104, 104, 'pad') + head(26, 88) + limb(44, 92, 100, 92) + limb(100, 92, 126, 104) + limb(126, 104, 126, 140) + arm;
const MOVES = {
  incline: fig('Flat', lying(limb(54, 83, 76, 83, 'mus') + pressArm(50, 90, 100)))
    + fig('Incline', limb(36, 78, 92, 122, 'pad') + head(38, 54) + limb(50, 68, 94, 104) + limb(94, 104, 122, 100) + limb(122, 100, 126, 140) + limb(61, 66, 74, 77, 'mus') + pressArm(54, 70, 115)),
  longhead: fig('Pressing', lying(pressArm(50, 90, 100, limb(43, 86, 43, 66, 'mus'))))
    + fig('Overhead', head(94, 50) + limb(74, 68, 74, 108) + limb(74, 108, 70, 144) + limb(74, 68, 70, 36) + limb(64, 70, 61, 40, 'mus') + joint(70, 36, -150, -10, limb(70, 36, 70, 6))),
  seatedcurl: fig('Lying', limb(18, 98, 140, 98, 'pad') + head(16, 78) + limb(32, 84, 82, 84) + limb(82, 84, 116, 84) + limb(80, 76, 114, 76, 'mus') + joint(116, 84, 0, -105, limb(116, 84, 148, 84)))
    + fig('Seated', limb(42, 38, 42, 102, 'pad') + limb(42, 102, 88, 102, 'pad') + head(56, 22) + limb(56, 40, 56, 88) + limb(56, 88, 98, 88) + limb(52, 96, 96, 96, 'mus') + joint(98, 88, 0, 100, limb(98, 88, 134, 88))),
  overhead: fig('Pushdown', head(70, 24) + limb(70, 42, 70, 92) + limb(70, 92, 66, 142) + limb(70, 46, 72, 80) + limb(63, 48, 65, 80, 'mus') + joint(72, 80, -110, -8, limb(72, 80, 72, 112)))
    + fig('Overhead', head(94, 50) + limb(74, 68, 74, 108) + limb(74, 108, 70, 144) + limb(74, 68, 70, 36) + limb(64, 70, 61, 40, 'mus') + joint(70, 36, -150, -10, limb(70, 36, 70, 6))),
  calf: fig('Seated', limb(30, 96, 78, 96, 'pad') + head(48, 22) + limb(48, 40, 48, 84) + limb(48, 84, 92, 84) + limb(92, 84, 92, 126) + limb(85, 90, 86, 116, 'mus') + joint(108, 132, 0, 20, limb(92, 130, 108, 132)))
    + fig('Standing', head(78, 14) + limb(78, 32, 78, 74) + limb(78, 74, 78, 126) + limb(70, 78, 72, 116, 'mus') + joint(96, 132, 0, 25, limb(78, 130, 96, 132))),
};

function fixItem(f) {
  return `<div class="item"><h3>${esc(f.title)}</h3><p>${esc(f.why)}</p>
  <span class="tag">Payoff: <b>${f.payoff}</b>. Evidence: <b>${f.sure}</b></span>${study(f.evidence)}
  ${f.kind === 'add' ? `<label class="pick"><input type="checkbox" id="pick-${f.id}" data-id="${f.id}" ${off.has(f.id) ? '' : 'checked'}>Add this to my routines</label>` : ''}</div>`;
}
const item = x => `<div class="item"><h3>${esc(x.title)}</h3><p>${esc(x.why)}</p>${x.move ? `<details><summary>Show the difference</summary><div class="figs">${MOVES[x.move]}</div></details>` : ''}<span class="tag">Evidence: <b>${x.sure}</b></span>${study(x.evidence)}
  ${x.kind === 'swap' ? `<label class="pick"><input type="checkbox" id="pick-${x.id}" data-swap="${x.id}" ${on.has(x.id) ? 'checked' : ''}>Swap this in my routines</label>` : ''}</div>`;

const DIR = { up: ['Up', 'up'], down: ['Down', ''], flat: ['Holding steady', 'quiet'], unclear: ['Unclear', 'quiet'] };
function trendBox({ lifts, muscles }) {
  const up = Object.keys(muscles).filter(k => muscles[k] === 'up').map(k => nameOf(k).toLowerCase()), and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
  const line = l => `<div class="trend"><b>${esc(l.title)}</b><span class="${DIR[l.trend][1]}">${l.trend === 'up' || l.trend === 'down' ? `${DIR[l.trend][0]} about ${Math.max(1, Math.round(Math.abs(l.change) * 100))}%` : DIR[l.trend][0]}</span></div>`;
  const text = !lifts.length ? ['Not enough to go on yet', 'We need at least 4 sessions of the same lift, over 2 weeks or more, with sets of 12 reps or fewer.']
    : up.length ? [`Your lifts for ${and(up)} are going up`, 'What you\'re doing there is working, so fixes for them rank lower.'] : ['No clear trend yet', 'Nothing is clearly going up across a whole muscle. That\'s normal over a few weeks.'];
  const top = lifts.slice(0, 5), rest = lifts.slice(5), bouncy = lifts.some(l => l.trend === 'unclear');
  return `<div class="item"><h3>${text[0]}</h3><p>${text[1]}</p>${top.length ? `<div>${top.map(line).join('')}</div>` : ''}${rest.length ? `<details><summary>${plural(rest.length, 'more lift')}</summary>${rest.map(line).join('')}</details>` : ''}
  ${lifts.length ? `<p>This is estimated from weight and reps over up to 8 weeks. It shows strength, not muscle size.${bouncy ? ' Unclear means the numbers bounce too much to call.' : ''}${lifts.some(l => l.trend === 'down') ? ' Down can just mean lighter days or a hard week. The log can\'t say which.' : ''}</p><span class="tag">Evidence: <b>Weak</b></span>${study('strength')}` : ''}</div>`;
}

const change = c => c.type === 'swap' ? `<li><span class="plus">Swap</span> ${esc(c.from.title)} for ${esc(c.template.title)}</li>`
  : `<li><span class="${c.type === 'cut' ? 'minus' : 'plus'}">${c.type === 'cut' ? '-' : '+'}${plural(c.sets, 'set')}</span> ${esc(c.template.title)}${c.type === 'cut' || c.existing ? '' : ' (new)'}</li>`;

// Redrawing a list closes what was open in it, so remember and reopen.
const spot = d => `${d.closest('[id]')?.id}|${d.closest('.item')?.querySelector('h3')?.textContent}|${d.querySelector('summary').textContent}`;
function render() {
  const open = new Set([...document.querySelectorAll('details[open]')].map(spot));
  draw();
  for (const d of document.querySelectorAll('details')) if (open.has(spot(d))) d.open = true;
}
function draw() {
  const a = audit({ ...data, goal }), m = a.measure;
  last = a; $('share').disabled = m.empty;
  for (const s of document.querySelectorAll('.chart, main, .how, .change, .sharebar')) s.hidden = m.empty;
  if (m.empty) {
    $('head').textContent = 'No workouts to audit yet'; $('sub').textContent = 'Log a week or two in Hevy, then come back.';
    for (const id of ['bars', 'fix', 'tips', 'relax', 'plan', 'scale', 'effort', 'trends']) $(id).innerHTML = '';
    $('extra').textContent = $('planline').textContent = $('savenote').textContent = ''; $('tipbox').hidden = $('fixmore').hidden = $('samebox').hidden = $('save').hidden = true; $('samenote').textContent = ''; return;
  }
  $('samebox').hidden = false;
  const picked = [...a.fix.filter(f => f.kind === 'add' && !off.has(f.id)), ...a.overlap.filter(o => on.has(o.id))];
  const p = plan({ picked, ...data, measured: m, sameTime: same, goal });
  current = p;
  const n = a.fix.length;
  $('head').textContent = n ? `${plural(n, 'thing')} worth fixing, ${a.relax.length} to stop stressing about` : 'Nothing big to fix. Keep doing what you\'re doing.';
  const day = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  $('sub').textContent = `${live ? 'Based' : 'This is a made-up lifter. Connect Hevy to see your own. Based'} on ${plural(m.workouts, 'workout')} and ${plural(m.sets, 'hard set')} from ${day(m.window.start)} to ${day(m.window.end)}.`
    + (m.daysOff ? ` We left out about ${m.daysOff} days when you weren't training, so a break doesn't make your numbers look low.` : '')
    + (m.stale ? ' You haven\'t logged anything recently, so this uses the last 4 weeks you trained.' : m.workouts < 4 ? ' That\'s not much to go on, so take this as a rough first look.' : '');

  const top = Math.max(24, ...MUSCLES.filter(x => x.core).map(x => Math.max(m.muscles[x.id].perWeek, p.after[x.id]))), W = Math.ceil(top + 1), pc = v => (v / W * 100).toFixed(2) + '%';
  $('scale').innerHTML = [[0, 'Too few'], [LINES.min, 'Best value'], [11, 'Still growing'], [19, 'Small returns']].map(([v, t], i, all) => `<span style="left:${pc(v)};width:${pc((all[i + 1]?.[0] ?? W) - v)}">${t}<br>${v}${i === 3 ? '+' : ''}</span>`).join('');
  $('bars').innerHTML = MUSCLES.filter(x => x.core).map(x => {
    const M = m.muscles[x.id], more = Math.max(0, p.after[x.id] - M.perWeek), less = Math.max(0, M.perWeek - p.after[x.id]), low = tierOf(M.perWeek) === 'low';
    return `<div class="row${low ? ' low' : ''}"><b>${x.name}</b><div class="track" style="--a:${pc(LINES.min)};--b:${pc(LINES.good)};--u:${100 / W}cqw"><i class="d" style="width:${pc(M.direct)}"></i><i class="i" style="width:${pc(M.indirect)}"></i><i class="p" style="width:${pc(more)}"></i></div><span class="v">${r1(M.perWeek)}${more >= .05 || less >= .05 ? `<small>to ${r1(p.after[x.id])}</small>` : ''}</span></div>`;
  }).join('');
  $('extra').textContent = 'Also counted: ' + MUSCLES.filter(x => !x.core).map(x => `${x.name.toLowerCase()} ${r1(m.muscles[x.id].perWeek)}`).join(', ') + '.' + (m.unknown.length ? ` Skipped because Hevy didn't return details: ${m.unknown.slice(0, 5).join(', ')}.` : '');

  $('fix').innerHTML = a.fix.map(fixItem).join('') || '<div class="item"><h3>Nothing here</h3><p>Every muscle is getting enough sets to grow.</p></div>';
  $('fixmore').hidden = !a.more; $('fixmore').textContent = `Plus ${a.more} more we left out so this stays doable. Fix these first, then check back.`;
  $('effort').innerHTML = item(a.effort); $('trends').innerHTML = trendBox(a.progress);
  const tips = [...a.overlap, ...a.tips]; $('tips').innerHTML = tips.map(item).join(''); $('tipbox').hidden = !tips.length;
  $('relax').innerHTML = a.relax.map(item).join('');

  $('plan').innerHTML = p.routines.map(x => `<div><h3>${esc(x.r.title)}</h3><ul>${x.changes.map(change).join('')}</ul></div>`).join('');
  const none = !p.routines.length, todo = p.unplaced.map(u => u.kind === 'swap' ? `swap ${u.from} for ${u.to}` : `add ${u.add} sets a week of ${u.exercise ?? nameOf(u.muscle).toLowerCase()}`).join(', ');
  const t = p.traded, room = MUSCLES.some(x => x.core && m.muscles[x.id].perWeek >= CUT_FROM);
  $('samenote').textContent = !same ? 'Trades added sets for cuts from muscles at 19 or more sets a week. Nothing gets cut below 11.'
    : !t.added ? 'No sets to trade yet. Pick a fix to add first.' : t.cut === t.added ? `Traded ${t.added} added sets for ${t.cut} cut sets, so your sessions stay about as long.`
    : t.cut ? `Traded ${t.cut} of the ${t.added} added sets. The rest had nothing safe to cut in the same routine, so those sessions run a bit longer.`
    : room ? 'We couldn\'t trade any. Cutting would leave a muscle under 11 sets, or the sets are in a different routine.' : 'No muscle is at 19 or more sets, so there\'s nothing to trade.';
  $('planline').textContent = none ? (picked.length ? `We couldn't match your recent workouts to a saved routine, so do this yourself: ${todo}.` : a.fix.some(f => f.kind === 'add') || a.overlap.length ? 'Pick a fix or a swap above to see how it changes your routines.' : 'No changes needed.')
    : 'We spread the sets you picked over the routines you already run. We use exercises you already do when we can.' + (todo ? ` We couldn't place everything, so do this yourself: ${todo}.` : '');
  $('save').hidden = none; $('save').disabled = !live || saved;
  $('save').textContent = saved ? 'Saved' : `Save ${p.routines.length === 1 ? 'a copy' : `${p.routines.length} copies`} to Hevy`;
  if (!saved) $('savenote').textContent = none ? '' : live ? 'Saves new routines with "(audit)" in the name. Your originals don\'t change.' : 'This is a made-up lifter. Connect Hevy to save changes to your own routines.';
}

const say = t => { $('msg').textContent = t; $('msg').hidden = !t; };
const api = async (path, opt) => {
  let r, b; try { r = await fetch(path, opt); b = await r.json(); } catch { throw new Error('Couldn\'t reach the app\'s server. Is it still running?'); }
  if (!r.ok) throw Object.assign(new Error(b.error ?? 'Something went wrong.'), b); return b;
};
const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

$('goals').insertAdjacentHTML('beforeend', Object.entries(GOALS).map(([k, g]) => `<label><input type="radio" name="goal" id="goal-${k}" value="${k}" ${k === goal ? 'checked' : ''}><span>${g.name}</span></label>`).join(''));
$('goals').addEventListener('change', e => { goal = e.target.value; store.set('goal', goal); off.clear(); on.clear(); saved = false; render(); });
$('fix').addEventListener('change', e => { const id = e.target.dataset.id; if (!id) return; e.target.checked ? off.delete(id) : off.add(id); saved = false; render(); $('pick-' + id)?.focus(); });

$('tips').addEventListener('change', e => { const id = e.target.dataset.swap; if (!id) return; e.target.checked ? on.add(id) : on.delete(id); saved = false; render(); $('pick-' + id)?.focus(); });
$('same').checked = same;
$('same').addEventListener('change', e => { same = e.target.checked; store.set('same', same); saved = false; render(); });

let food = FOOD[store.get('food')] ? store.get('food') : 'maintain';
$('food').innerHTML = Object.entries(FOOD).map(([k, f]) => `<label><input type="radio" name="food" value="${k}" ${k === food ? 'checked' : ''}><span>${f.name}</span></label>`).join('');
const showFood = () => { const g = guide(food); $('foodtext').textContent = g.text; $('foodsure').innerHTML = `Evidence: <b>${g.sure}</b>`; $('foodev').innerHTML = study(g.evidence); };
$('food').addEventListener('change', e => { food = e.target.value; store.set('food', food); showFood(); }); showFood();

// The card is drawn on a canvas here and saved from here. It never goes to the server.
const drawShare = () => { const c = cardData(last, { sample: !live, name: live && $('showname').checked ? server?.username : null }); drawCard($('canvas').getContext('2d'), c); $('canvas').setAttribute('aria-label', c.alt); };
$('share').addEventListener('click', async () => { $('showname').checked = false; $('namebox').hidden = !live || !server?.username; $('card').showModal(); try { await document.fonts.load('800 60px Archivo'); } catch {} drawShare(); });
$('showname').addEventListener('change', drawShare);
$('closecard').addEventListener('click', () => $('card').close());
$('download').addEventListener('click', () => $('canvas').toBlob(b => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: 'gains-audit.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }, 'image/png'));

function protein() {
  const v = parseFloat($('bw').value), kg = $('unit').value === 'lb' ? v / 2.20462 : v;
  $('prot').textContent = kg >= 25 && kg <= 320 ? `About ${proteinFor(kg).low} to ${proteinFor(kg).high} g a day` : 'Enter your body weight';
}
const bw = store.get('bw'); if (bw) { $('bw').value = bw.v; $('unit').value = bw.u === 'kg' ? 'kg' : 'lb'; }
for (const id of ['bw', 'unit']) $(id).addEventListener('input', () => { store.set('bw', { v: $('bw').value, u: $('unit').value }); protein(); });
document.querySelectorAll('[data-ev]').forEach(d => { d.innerHTML = study(d.dataset.ev); });

$('connect').addEventListener('click', async () => {
  if (live) { try { await post('/api/logout', {}); } catch {} location.reload(); return; }
  if (!server) return say('This preview only has the sample lifter. Connecting Hevy works when you run the app on your laptop.');
  if (!server.configured) return say('Add your Hevy client ID and secret to the .env file, then restart the server.');
  location.href = '/login';
});
$('save').addEventListener('click', () => { $('dlgl').innerHTML = current.routines.map(x => `<li>${esc(x.r.title)} (audit)</li>`).join(''); $('dlg').showModal(); });
$('no').addEventListener('click', () => $('dlg').close());
$('yes').addEventListener('click', async () => {
  $('dlg').close(); $('save').disabled = true; $('save').textContent = 'Saving';
  try { const r = await post('/api/routines', { routines: current.routines.map(routineCopy) }); saved = true; render(); $('savenote').textContent = `Saved ${r.saved.join(', ')}. Open Hevy to use them.`; }
  catch (e) { render(); $('savenote').textContent = e.message + (e.saved?.length ? ` These did save: ${e.saved.join(', ')}. Delete them in Hevy before you try again.` : ' Nothing was saved.'); }
});

render(); protein();
const why = { '#declined': 'You didn\'t connect Hevy, so this is still the sample lifter.', '#login-expired': 'That login expired. Try connecting again.' }[location.hash];
if (why) { say(why); history.replaceState(null, '', location.pathname); }
try { const r = await fetch('./api/me'), b = await r.json(); if (b.app === 'gains-audit') server = b; } catch {}
if (server?.connected) {
  $('who').textContent = server.username ?? 'Connected'; $('connect').textContent = 'Disconnect';
  say('Loading your workouts from Hevy');
  try { data = await api('/api/data'); live = true; say(''); render(); }
  catch (e) { $('who').textContent = 'Sample lifter'; say(`${e.message} Showing the sample lifter for now.`); live = false; $('connect').textContent = 'Connect Hevy'; }
}
