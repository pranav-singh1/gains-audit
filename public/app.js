import { MUSCLES, GOALS, LINES, CUT_FROM, LEAVE_OUT, withPicks, audit, plan, leftovers, routineCopy, tierOf, nameOf, r1, breakNote } from './engine.js';
import { EVIDENCE } from './evidence.js';
import { protein as proteinFor, guide, FOOD } from './nutrition.js';
import { cardData, drawCard } from './share.js';
import { icon } from './icons.js';
import { sessions, routineLog, behind, setText, calendar } from './log.js';
import { FREE_ROUTINES, slots, wanted, chooseCopies, handSteps } from './saving.js';
import * as demo from './demo.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get: k => { try { return JSON.parse(localStorage.getItem('gains-' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('gains-' + k, JSON.stringify(v)); } catch {} } };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

let data = { workouts: demo.workouts(), templates: demo.templates, routines: demo.routines };
let live = false, server = null, goal = GOALS[store.get('goal')] ? store.get('goal') : 'balanced', off = new Set(), on = new Set(), same = store.get('same') === true, last = null, current = null;
let days = [], muscle = null, pro = store.get('pro'), picks = new Map(), done = new Set(), chosen = [];
const placed = Object.assign({}, store.get('muscles')); // exercise id to the muscle someone picked for it
let oddFor = null;
const fresh = new Set(); // copies saved during this visit
const reset = () => { picks.clear(); done.clear(); $('savenote').textContent = ''; };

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
  <div class="meta"><span class="tag">Payoff: <b>${f.payoff}</b>. Evidence: <b>${f.sure}</b></span>${study(f.evidence)}</div>
  ${f.kind === 'add' ? `<label class="pick"><input type="checkbox" id="pick-${f.id}" data-id="${f.id}" ${off.has(f.id) ? '' : 'checked'}>Add this to my plan</label>` : ''}</div>`;
}
const item = x => `<div class="item"><h3>${esc(x.title)}</h3><p>${esc(x.why)}</p>${x.move ? `<details><summary>Show the difference</summary><div class="figs">${MOVES[x.move]}</div></details>` : ''}<div class="meta"><span class="tag">Evidence: <b>${x.sure}</b></span>${study(x.evidence)}</div>
  ${x.kind === 'swap' ? `<label class="pick"><input type="checkbox" id="pick-${x.id}" data-swap="${x.id}" ${on.has(x.id) ? 'checked' : ''}>Swap this in my routines</label>` : ''}</div>`;

const DIR = { up: ['Up', 'up'], down: ['Down', ''], flat: ['Holding steady', 'quiet'], unclear: ['Unclear', 'quiet'] };
function trendBox({ lifts, muscles, machines = {} }) {
  const up = Object.keys(muscles).filter(k => muscles[k] === 'up').map(k => nameOf(k).toLowerCase()), and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
  const line = l => `<div class="trend"><b>${esc(l.title)}</b><span class="${DIR[l.trend][1]}">${l.trend === 'up' || l.trend === 'down' ? `${DIR[l.trend][0]} about ${Math.max(1, Math.round(Math.abs(l.change) * 100))}%` : l.jump ? 'One big jump' : DIR[l.trend][0]}</span></div>`;
  const text = !lifts.length ? ['Not enough to go on yet', 'We need at least 4 sessions of the same lift, over 2 weeks or more, with sets of 12 reps or fewer.']
    : up.length ? [`Your lifts for ${and(up)} are going up`, `${Object.keys(muscles).some(k => muscles[k] === 'up' && machines[k]) ? 'If you used the same machines, what' : 'What'} you're doing there is working, so fixes for them rank lower.`] : ['No clear trend yet', 'Nothing is clearly going up across a whole muscle. That\'s normal over a few weeks.'];
  const top = lifts.slice(0, 5), rest = lifts.slice(5), bouncy = lifts.some(l => l.trend === 'unclear' && !l.jump);
  return `<div class="item"><h3>${text[0]}</h3><p>${text[1]}</p>${top.length ? `<div>${top.map(line).join('')}</div>` : ''}${rest.length ? `<details><summary>${plural(rest.length, 'more lift')}</summary>${rest.map(line).join('')}</details>` : ''}
  ${lifts.length ? `<p>This is estimated from weight and reps over up to 8 weeks. It shows strength, not muscle size.${bouncy ? ' Unclear means the numbers bounce too much to call.' : ''}${lifts.some(l => l.trend === 'down') ? ' Down can just mean lighter days or a hard week. The log can\'t say which.' : ''}</p>${lifts.some(l => l.vary) ? `<p><b>Switched gyms or machines?</b> 200 on one leg press might feel like 150 on another, so a new machine can make you look weaker or stronger when you're not. ${live ? 'Your' : 'The'} log doesn't say which machine it was, so only compare numbers from the same one.${lifts.some(l => l.jump) ? ' One big jump means most of the change came all at once, so we don\'t call it up or down.' : ''} This is our own caution, not from a study.</p>` : ''}<div class="meta"><span class="tag">Evidence: <b>Weak</b></span>${study('strength')}</div>` : ''}</div>`;
}

const FROM = { log: 'Your log', study: 'Study', call: 'Our call' };
const reasonList = c => `<details><summary>Why this?</summary><ul class="why">${c.why.map(w => `<li><b class="from-${w.from}">${FROM[w.from]}</b><span>${esc(w.text)}${w.evidence ? ` <a href="${EVIDENCE[w.evidence].url}" target="_blank" rel="noopener">${esc(EVIDENCE[w.evidence].cite)}</a>` : ''}</span></li>`).join('')}</ul></details>`;
const change = x => (c, i) => `<li id="chg-${esc(x.r.id)}-${i}">` + (c.type === 'swap' ? `<span class="plus">Swap</span> ${esc(c.from.title)} for ${esc(c.template.title)}`
  : `<span class="${c.type === 'cut' ? 'minus' : 'plus'}">${c.type === 'cut' ? '-' : '+'}${plural(c.sets, 'set')}</span> ${esc(c.template.title)}${c.type === 'cut' || c.existing ? '' : ' (new)'}`) + reasonList(c) + '</li>';

// The new routine a set of hand logged days would turn into, with the changes already in it.
const built = x => `<details id="built-${esc(x.r.id)}"><summary>See the new routine</summary><p>The lifts you do most on these days, with the sets and weights from the last time you did each, plus the changes above.</p><ul>${routineCopy(x).routine.exercises.map(e => `<li>${esc(data.templates.find(t => t?.id === e.exercise_template_id)?.title ?? 'Exercise')}, ${plural(e.sets.length, 'set')}</li>`).join('')}</ul></details>`;

// Redrawing a list closes what was open in it, so remember and reopen.
const spot = d => `${d.closest('[id]')?.id}|${d.closest('.item')?.querySelector('h3')?.textContent}|${d.querySelector('summary').textContent}`;
function render() {
  const open = new Set([...document.querySelectorAll('details[open]')].map(spot));
  draw();
  for (const d of document.querySelectorAll('details')) if (open.has(spot(d))) d.open = true;
}
const withPlaced = () => ({ ...data, templates: withPicks({ ...data, picks: placed }) });
function draw(data = withPlaced()) { // everything in here sees the picked muscles
  const a = audit({ ...data, goal }), m = a.measure;
  last = a; $('share').disabled = m.empty;
  for (const s of document.querySelectorAll('.log, .chart, main, .how, .change, .sharebar')) s.hidden = m.empty;
  for (const s of document.querySelectorAll('.src')) { s.textContent = live ? 'Your Hevy log' : 'Sample lifter, not you'; s.classList.toggle('mine', live); }
  if (m.empty) {
    $('head').textContent = 'No workouts to audit yet'; $('sub').textContent = 'Log a week or two in Hevy, then come back.';
    for (const id of ['cal', 'routinelist', 'bars', 'fix', 'tips', 'relax', 'plan', 'scale', 'effort', 'trends']) $(id).innerHTML = '';
    $('extra').textContent = $('planline').textContent = $('savenote').textContent = ''; $('tipbox').hidden = $('fixmore').hidden = $('samebox').hidden = $('save').hidden = $('room').hidden = $('copysteps').hidden = true; $('samenote').textContent = ''; return;
  }
  $('samebox').hidden = false;
  const picked = [...a.fix.filter(f => f.kind === 'add' && !off.has(f.id)), ...a.overlap.filter(o => on.has(o.id))];
  const p = plan({ picked, ...data, measured: m, sameTime: same, goal });
  current = p;
  const n = a.fix.length;
  $('head').textContent = n ? `${plural(n, 'thing')} worth fixing, ${a.relax.length} to stop stressing about` : 'Nothing big to fix. Keep doing what you\'re doing.';
  const day = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  $('sub').textContent = `${live ? 'From your own Hevy log:' : 'This is a made-up lifter. Connect Hevy to see your own. Based on'} ${plural(m.workouts, 'workout')} and ${plural(m.sets, 'hard set')} from ${day(m.window.start)} to ${day(m.window.end)}.`
    + breakNote(m)
    + (m.stale ? ' You haven\'t logged anything recently, so this uses the last 4 weeks you trained.' : m.workouts < 4 ? ' That\'s not much to go on, so take this as a rough first look.' : '');

  days = sessions({ ...data, measured: m }); drawLog();
  $('charthint').textContent = `Built from ${live ? 'your' : 'the sample lifter\'s'} ${plural(m.workouts, 'logged workout')}. Pick a muscle to see exactly which ones.`;

  const top = Math.max(24, ...MUSCLES.filter(x => x.core).map(x => Math.max(m.muscles[x.id].perWeek, p.after[x.id]))), W = Math.ceil(top + 1), pc = v => (v / W * 100).toFixed(2) + '%';
  $('scale').innerHTML = [[0, 'Too few'], [LINES.min, 'Best value'], [11, 'Still growing'], [19, 'Small returns']].map(([v, t], i, all) => `<span style="left:${pc(v)};width:${pc((all[i + 1]?.[0] ?? W) - v)}">${t}<br>${v}${i === 3 ? '+' : ''}</span>`).join('');
  $('bars').innerHTML = MUSCLES.filter(x => x.core).map(x => {
    const M = m.muscles[x.id], more = Math.max(0, p.after[x.id] - M.perWeek), less = Math.max(0, M.perWeek - p.after[x.id]), low = tierOf(M.perWeek) === 'low';
    const now = muscle === x.id, to = more >= .05 || less >= .05 ? r1(p.after[x.id]) : null;
    return `<div class="mus${low ? ' low' : ''}"><button class="row" id="row-${x.id}" data-m="${x.id}" aria-expanded="${now}" aria-label="${x.name}, ${r1(M.perWeek)} sets a week${low ? ', too few' : ''}${to == null ? '' : `, ${to} with your fixes`}. Show the workouts behind this"><b>${x.name}</b><span class="track" style="--a:${pc(LINES.min)};--b:${pc(LINES.good)}"><i class="d" style="width:${pc(M.direct)}"></i><i class="i" style="width:${pc(M.indirect)}"></i><i class="p" style="width:${pc(more)}"></i></span><span class="v">${r1(M.perWeek)}${to == null ? '' : `<small>to ${to}</small>`}</span></button>${now ? proof(x, m) : ''}</div>`;
  }).join('');
  drawOdd(m.unplaced);
  $('extra').textContent = 'Also counted: ' + MUSCLES.filter(x => !x.core).map(x => `${x.name.toLowerCase()} ${r1(m.muscles[x.id].perWeek)}`).join(', ') + '.' + (m.muscles.abductors.perWeek ? ' Hip abduction mostly works the side of your glutes, so it\'s listed apart from them. That\'s going by anatomy, not a growth study.' : ''); // lifts Hevy sent no details for are listed in drawOdd

  $('fix').innerHTML = a.fix.map(fixItem).join('') || '<div class="item"><h3>Nothing here</h3><p>Every muscle is getting enough sets to grow.</p></div>';
  $('fixmore').hidden = !a.more; $('fixmore').textContent = `Plus ${a.more} more we left out so this stays doable. Fix these first, then check back.`;
  $('effort').innerHTML = item(a.effort); $('trends').innerHTML = trendBox(a.progress);
  const tips = [...a.overlap, ...a.tips]; $('tips').innerHTML = tips.map(item).join(''); $('tipbox').hidden = !tips.length;
  $('relax').innerHTML = a.relax.map(item).join('');

  $('plan').innerHTML = p.routines.map(x => `<div><h3>${esc(x.r.title)}</h3><ul>${x.changes.map(change(x)).join('')}</ul><label class="pick" data-copy="${esc(x.r.id)}"><input type="checkbox"><span></span></label></div>`).join('')
    + p.days.map(x => `<div><h3>${live ? 'Your' : 'Their'} ${esc(x.r.title.toLowerCase())}s</h3><p>${plural(x.count, 'workout')} logged without a saved routine, last on ${day(x.last)}. Add this next time, or save a new routine built from them.</p><ul>${x.changes.map(change(x)).join('')}</ul>${built(x)}<label class="pick" data-copy="${esc(x.r.id)}"><input type="checkbox"><span></span></label></div>`).join('');
  const none = !p.routines.length, nowhere = none && !p.days.length, todo = leftovers(p.unplaced).join(' ');
  const t = p.traded, room = MUSCLES.some(x => x.core && m.muscles[x.id].perWeek >= CUT_FROM);
  $('samenote').textContent = !same ? 'Trades added sets for cuts from muscles at 19 or more sets a week. Nothing gets cut below 11.'
    : !t.added ? 'No sets to trade yet. Pick a fix to add first.' : t.cut === t.added ? `Traded ${t.added} added sets for ${t.cut} cut sets, so your sessions stay about as long.`
    : t.cut ? `Traded ${t.cut} of the ${t.added} added sets. The rest had nothing safe to cut in the same workout, so those sessions run a bit longer.`
    : room ? 'We couldn\'t trade any. Cutting would leave a muscle under 11 sets, or the sets are on a different day.' : 'No muscle is at 19 or more sets, so there\'s nothing to trade.';
  $('planline').textContent = nowhere ? (picked.length ? todo : a.fix.some(f => f.kind === 'add') || a.overlap.length ? 'Pick a fix or a swap above to see how it changes your routines.' : 'No changes needed.')
    : 'We spread the sets you picked over the days you already train, whether you ran a saved routine or logged them by hand. We use exercises you already do when we can.' + (todo && ` ${todo}`);
  drawSave(p);
}

const date = (t, o = { weekday: 'short', month: 'short', day: 'numeric' }) => new Date(t).toLocaleDateString(undefined, o);
const clock = t => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const weightUnit = () => { const u = store.get('bw')?.u; return u === 'kg' || u === 'lb' ? u : /-(US|LR|MM)$/i.test(navigator.language) ? 'lb' : 'kg'; };

// The calendar: one tile per logged workout, one icon per exercise. Then the saved routines.
function drawLog() {
  const mine = live ? 'Your' : 'The sample lifter\'s';
  $('logh').textContent = `${mine} ${days.length === 1 ? 'workout' : `${days.length} workouts`}`;
  $('logsub').textContent = `${live ? 'Straight from your Hevy log.' : 'Made up, so you can look around.'} Each icon is an exercise. Pick a workout to see every set we read.`;
  const l = days.at(-1), cal = calendar(days);
  $('latest').innerHTML = `${live ? 'Your latest workout' : 'Their latest workout'}: <b>${esc(l.title)}</b>, ${date(l.t)} at ${clock(l.t)}`;
  $('seeall').textContent = days.length === 1 ? 'See it' : `See all ${days.length} workouts`;
  $('dots').innerHTML = cal.flat().map(c => `<i class="${c.workouts.length ? 'on' : ''}"></i>`).join('');
  const tile = d => `<button class="wo" data-w="${d.i}" aria-label="${esc(d.title)}, ${date(d.t)}, ${plural(d.sets, 'set')}. Show what we read"><span class="wd">${date(d.t, { month: 'short', day: 'numeric' })}</span><b>${esc(d.title)}</b><span class="icons">${d.items.slice(0, d.items.length > 10 ? 9 : 10).map(x => `<span class="${x.counted ? '' : 'no'}" title="${esc(x.title)}, ${plural(x.done.length, 'set')}">${icon(x.title, x.muscle)}</span>`).join('')}${d.items.length > 10 ? `<small>+${d.items.length - 9}</small>` : ''}</span><span class="wn">${plural(d.sets, 'set')}</span></button>`;
  const rs = routineLog(data.routines.filter(r => !String(r?.id).startsWith('saved-')), days);
  $('routinelist').innerHTML = rs.length ? `<h3>${live ? 'Your' : 'Their'} ${plural(rs.length, 'saved routine')}</h3><ul>${rs.map(r => `<li><b>${esc(r.title)}</b><span>${plural(r.exercises, 'exercise')}. ${r.times ? `Done ${r.times === 1 ? 'once' : `${r.times} times`}, last on ${date(r.last)}` : 'Not done in these workouts'}</span></li>`).join('')}</ul>` : '';
  $('cal').innerHTML = `<div class="week names" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span>${x}</span>`).join('')}</div>`
    + cal.map(w => `<div class="week">${w.map(c => `<div class="day${c.workouts.length ? '' : ' rest'}">${c.workouts.map(tile).join('') || `<span class="wd">${c.date.getDate()}</span>`}</div>`).join('')}</div>`).join('');
}

// Lifts we couldn't place, each with a muscle picker. Opens by itself while any still need one.
const ODD = { missing: 'Hevy sent no details for it.', muscle: 'Hevy doesn\'t say which muscle it trains.', shoulder: 'It\'s a shoulder lift, but the name doesn\'t say front, side or rear.' };
function drawOdd(list) {
  const todo = list.filter(u => !u.pick).length;
  $('odd').hidden = !list.length;
  $('oddsum').textContent = todo ? `We couldn't place ${plural(todo, 'lift')}` : `Muscles picked for ${plural(list.length, 'lift')}`;
  if (oddFor !== data) { oddFor = data; $('odd').open = todo > 0; }
  const row = (u, i) => {
    const first = u.why === 'shoulder' ? ['side_delts', 'rear_delts', 'front_delts'] : [], order = [...first.map(id => MUSCLES.find(x => x.id === id)), ...MUSCLES.filter(x => !first.includes(x.id))];
    const now = u.pick === LEAVE_OUT ? 'Left out, so its sets don\'t count.' : u.pick ? `Counts for ${nameOf(u.pick).toLowerCase()}, your pick.` : `${ODD[u.why]} ${u.why === 'shoulder' ? 'Counted as front for now.' : u.partly ? 'Only its helping muscles count so far.' : 'Not counted yet.'}`;
    return `<li><label for="odd-${i}"><b>${esc(u.title)}</b><span>${plural(u.sets, 'set')}. ${now}</span></label><select id="odd-${i}" data-odd="${esc(u.id)}"><option value="">${u.pick ? 'Undo my pick' : 'Pick its main muscle'}</option>${order.map(x => `<option value="${x.id}"${u.pick === x.id ? ' selected' : ''}>${x.name}</option>`).join('')}<option value="${LEAVE_OUT}"${u.pick === LEAVE_OUT ? ' selected' : ''}>Leave it out</option></select></li>`;
  };
  const rows = list.map(row);
  $('oddlist').innerHTML = `<ul>${rows.slice(0, 5).join('')}</ul>${rows.length > 5 ? `<details><summary>${rows.length - 5} more</summary><ul>${rows.slice(5).join('')}</ul></details>` : ''}`;
}

// Under a muscle: every exercise that fed its number, on which days, and the math.
function proof(x, m) {
  const b = behind(days, x.id, m.weeks), line = [b.direct ? plural(b.direct, 'direct set') : '', b.helping ? `${plural(b.helping, 'helping set')} at half credit` : ''].filter(Boolean).join(' + ');
  if (!b.exercises.length) return `<div class="proof"><p>None of the ${plural(m.workouts, 'workout')} we read had a set for this.</p></div>`;
  return `<div class="proof"><p>${line}, over ${plural(r1(m.weeks), 'week')}, comes to <b>${r1(b.perWeek)} a week</b>.</p>${b.exercises.map(e =>
    `<div class="ex"><p>${icon(e.title, e.muscle)}<b>${esc(e.title)}</b> <span>${e.weight === 1 ? 'direct' : 'helping, counts half'}, ${r1(e.perWeek)} a week</span></p><div class="chips">${e.days.map(d => `<button data-w="${d.i}" aria-label="${date(d.t)}, ${plural(d.sets, 'set')}. Open ${esc(d.title)}">${date(d.t, { month: 'short', day: 'numeric' })} <b>${plural(d.sets, 'set')}</b></button>`).join('')}</div></div>`).join('')}</div>`;
}
function openWorkout(i) {
  const d = days[i]; if (!d) return;
  $('wotitle').textContent = d.title; $('wowhen').textContent = `${live ? 'From your Hevy log' : 'Made-up sample workout'}, ${date(d.t, { weekday: 'long', month: 'long', day: 'numeric' })} at ${clock(d.t)}`;
  $('wolist').innerHTML = d.items.map(x => `<li>${icon(x.title, x.muscle)}<b>${esc(x.title)}</b><span>${plural(x.done.length, 'set')}: ${esc(setText(x.done, weightUnit()))}</span><small>${x.counted ? 'Counts for ' + Object.entries(x.credit).sort((a, b) => b[1] - a[1]).map(([k, w]) => `${nameOf(k).toLowerCase()} ${r1(w * x.done.length)}`).join(', ') : 'Not counted toward any muscle'}</small></li>`).join('') || '<li>No finished sets in this one.</li>';
  $('wo').showModal();
}
for (const id of ['cal', 'bars']) $(id).addEventListener('click', e => {
  const w = e.target.closest('[data-w]'), row = e.target.closest('[data-m]');
  if (w) return openWorkout(+w.dataset.w);
  if (row) { muscle = muscle === row.dataset.m ? null : row.dataset.m; const id = row.id; render(); $(id).focus(); }
});
$('oddlist').addEventListener('change', e => {
  const { odd } = e.target.dataset, { id, value } = e.target; if (!odd) return;
  if (value) placed[odd] = value; else delete placed[odd];
  store.set('muscles', placed); reset(); render(); $(id)?.focus();
});
$('woclose').addEventListener('click', () => $('wo').close());

// Free Hevy accounts hold 4 routines, and copies take up slots. Work out what fits before anyone presses save.
function drawSave(p) {
  const owned = x => x.hand && !done.has(x.r.id) && data.routines.some(r => r?.title === `${x.r.title} (audit)`);
  const all = [...p.routines, ...p.days.filter(x => !owned(x))], none = !all.length;
  const left = all.filter(x => !done.has(x.r.id)), want = left.filter(x => wanted(x, picks)), have = data.routines.length, s = slots({ have, need: want.length, pro });
  chosen = chooseCopies(left, s.room, picks);
  const allDone = !none && !left.length, full = chosen.length >= s.room;
  for (const l of $('plan').querySelectorAll('[data-copy]')) {
    const id = l.dataset.copy, box = l.querySelector('input'), saved = done.has(id), day = p.days.find(x => x.r.id === id), had = !!day && owned(day);
    box.hidden = had; l.hidden = !saved && !had && s.room === 0;
    box.checked = saved || chosen.some(x => x.r.id === id); box.disabled = saved || (full && !box.checked);
    l.querySelector('span').textContent = saved ? 'Saved to Hevy' : had ? `You already have "${day.r.title} (audit)" in Hevy` : day ? 'Save as a new routine' : 'Save a copy of this one';
  }
  $('room').hidden = none || allDone || !(s.tight || !s.room || (full && left.length > chosen.length));
  const who = live ? 'You have' : 'This lifter has', old = data.routines.filter(r => / \(audit\)$/.test(r?.title ?? '') && !fresh.has(r.title)).slice(0, 2).map(r => `"${r.title}"`);
  $('roomh').textContent = s.pro ? 'Hevy Pro has no routine limit' : !s.room ? 'No free routine slots' : s.short ? `Room for ${s.room} of these ${want.length} routines` : left.length > chosen.length ? `Room for ${plural(s.room, 'more routine')}` : 'These just fit';
  $('roomp').textContent = s.pro ? `${who} ${plural(have, 'routine')}, so all of these fit. Not on Pro anymore? Untick this.`
    : `${who} ${plural(have, 'routine')}, and Hevy's free plan stops at ${FREE_ROUTINES}. ` + (s.room ? 'We picked the biggest changes first. Swap the picks if you like, and make the rest by hand.' : 'You can still make these changes by hand in the routines you already have. It doesn\'t take a slot.')
      + (old.length ? ` If you're done with ${old.join(' and ')}, deleting ${old.length > 1 ? 'them' : 'it'} in Hevy frees up room.` : '');
  $('pro').checked = s.pro; $('recheck').hidden = !live || s.pro;
  $('copysteps').hidden = none && !p.days.length; $('copysteps').className = none || !s.room || !want.length ? 'solid' : '';
  $('save').hidden = none || allDone || !s.room || !want.length; $('save').disabled = !live || !chosen.length;
  $('save').textContent = `Save ${chosen.some(x => x.hand) ? plural(chosen.length, 'routine') : chosen.length === 1 ? '1 copy' : `${chosen.length} copies`} to Hevy`;
  $('saveinfo').textContent = none || allDone || !s.room ? '' : live ? 'Saves new routines with "(audit)" in the name. Your originals don\'t change.' : 'This is a made-up lifter. Connect Hevy to save changes to your own routines.';
}

const say = t => { $('msg').textContent = t; $('msg').hidden = !t; };
const api = async (path, opt) => {
  let r, b; try { r = await fetch(path, opt); b = await r.json(); } catch { throw new Error('Couldn\'t reach the app\'s server. Is it still running?'); }
  if (!r.ok) throw Object.assign(new Error(b.error ?? 'Something went wrong.'), b); return b;
};
const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

$('goals').insertAdjacentHTML('beforeend', Object.entries(GOALS).map(([k, g]) => `<label><input type="radio" name="goal" id="goal-${k}" value="${k}" ${k === goal ? 'checked' : ''}><span>${g.name}</span></label>`).join(''));
$('goals').addEventListener('change', e => { goal = e.target.value; store.set('goal', goal); off.clear(); on.clear(); reset(); render(); });
$('fix').addEventListener('change', e => { const id = e.target.dataset.id; if (!id) return; e.target.checked ? off.delete(id) : off.add(id); reset(); render(); $('pick-' + id)?.focus(); });

$('tips').addEventListener('change', e => { const id = e.target.dataset.swap; if (!id) return; e.target.checked ? on.add(id) : on.delete(id); reset(); render(); $('pick-' + id)?.focus(); });
$('same').checked = same;
$('same').addEventListener('change', e => { same = e.target.checked; store.set('same', same); reset(); render(); });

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
  if (!server.configured) return say('Connecting to Hevy isn\'t set up on this site yet. You can still look around with the sample lifter.');
  location.href = '/login';
});
$('plan').addEventListener('change', e => { const l = e.target.closest('[data-copy]'); if (!l) return; picks.set(l.dataset.copy, e.target.checked); drawSave(current); });
$('pro').addEventListener('change', e => { pro = e.target.checked; store.set('pro', pro); picks.clear(); drawSave(current); });
$('copysteps').addEventListener('click', async () => {
  const text = handSteps([...current.routines.filter(x => !done.has(x.r.id) || done.size === current.routines.length), ...current.days]);
  try { await navigator.clipboard.writeText(text); $('savenote').textContent = 'Copied. Paste it in your notes, then use it as you log or edit in Hevy.'; }
  catch { $('savenote').textContent = 'Your browser blocked copying. The same steps are listed above.'; }
});
$('recheck').addEventListener('click', async () => {
  $('recheck').disabled = true; $('savenote').textContent = 'Checking your routines';
  try { data = await api('/api/data'); render(); $('savenote').textContent = `Checked. You have ${plural(data.routines.length, 'routine')} in Hevy now.`; }
  catch (e) { $('savenote').textContent = e.message; }
  $('recheck').disabled = false;
});
$('save').addEventListener('click', () => { $('dlgl').innerHTML = chosen.map(x => `<li>${esc(x.r.title)} (audit)${x.hand ? ', built from days you logged by hand' : ''}</li>`).join(''); $('dlg').showModal(); });
$('no').addEventListener('click', () => $('dlg').close());
$('yes').addEventListener('click', async () => {
  $('dlg').close(); $('save').disabled = true; $('save').textContent = 'Saving';
  const sent = chosen;
  // Remember what made it, so trying again never saves the same copy twice and the slot count stays right.
  const keep = titles => { sent.slice(0, titles.length).forEach((x, i) => { done.add(x.r.id); fresh.add(titles[i]); data.routines = [...data.routines, { id: `saved-${data.routines.length}`, title: titles[i], exercises: [] }]; }); render(); };
  try { const r = await post('/api/routines', { routines: sent.map(routineCopy) }); keep(r.saved); $('savenote').textContent = `Saved ${r.saved.join(', ')}. Open Hevy to use ${r.saved.length === 1 ? 'it' : 'them'}.`; }
  catch (e) {
    const ok = e.saved ?? []; if (e.full) { pro = false; store.set('pro', false); }
    keep(ok); $('savenote').textContent = `${e.message}${ok.length ? ` These did save: ${ok.join(', ')}.` : ' Nothing was saved.'}`;
  }
});

render(); protein();
const why = { '#declined': 'You didn\'t connect Hevy, so this is still the sample lifter.', '#login-expired': 'That login expired. Try connecting again.' }[location.hash];
if (why) { say(why); history.replaceState(null, '', location.pathname); }
try { const r = await fetch('./api/me'), b = await r.json(); if (b.app === 'gains-audit') server = b; } catch {}
if (server?.connected) {
  $('who').textContent = server.username ?? 'Connected'; $('connect').textContent = 'Disconnect';
  document.body.classList.add('busy'); $('head').textContent = 'Reading your workouts from Hevy'; $('sub').textContent = 'This takes a few seconds.'; // don't show the sample as if it's theirs
  try { data = await api('/api/data'); live = true; render(); }
  catch (e) { $('who').textContent = ''; say(`${e.message} Showing the sample lifter for now.`); live = false; $('connect').textContent = 'Connect Hevy'; render(); }
  document.body.classList.remove('busy');
}
