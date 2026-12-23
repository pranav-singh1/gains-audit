// The share card. cardData picks the words, drawCard paints them. Both are plain functions with no network.
import { MUSCLES, LINES, r1 } from './engine.js';

export const SIZE = { w: 1080, h: 1350 };
const cut = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;

// name only shows up when the person turns it on.
export function cardData(a, { name = null, sample = false } = {}) {
  const m = a.measure, up = (a.progress?.lifts ?? []).filter(l => l.trend === 'up').slice(0, 2), good = (a.relax ?? []).find(x => x.id === 'ok');
  const lines = [
    a.fix[0] ? ['Fix first', a.fix[0].title] : ['Fix first', 'Nothing big right now'],
    up.length ? ['Going up', up.map(l => l.title).join(', ')] : null,
    good ? ['Not stressing', good.title] : a.relax[0] ? ['Not stressing', a.relax[0].title] : null,
  ].filter(Boolean).map(([k, v]) => [k, cut(String(v), 70)]);
  const bars = MUSCLES.filter(x => x.core).map(x => ({ name: x.name, value: r1(m.muscles[x.id].perWeek), low: m.muscles[x.id].perWeek < LINES.min }));
  const who = sample ? 'Sample lifter (made up)' : name ? cut(String(name), 30) : null;
  const sub = `${m.workouts} ${m.workouts === 1 ? 'workout' : 'workouts'}, ${m.sets} hard ${m.sets === 1 ? 'set' : 'sets'}`;
  return { title: 'My gains audit', who, sub, bars, lines, foot: 'Gains Audit, an independent companion for Hevy', alt: `Share card. ${sub}. ${lines.map(l => l.join(': ')).join('. ')}.` };
}

const font = (weight, px) => `${weight} ${px}px Archivo, "Helvetica Neue", Arial, sans-serif`;
// Shrinks text until it fits, then trims it if it still doesn't.
export function fit(ctx, text, max, weight, px, min = 22) {
  for (ctx.font = font(weight, px); px > min && ctx.measureText(text).width > max;) ctx.font = font(weight, px -= 2);
  while (text.length > 1 && ctx.measureText(text).width > max) text = text.replace(/.…?$/u, '') + '…';
  return text;
}
export function drawCard(ctx, c) {
  const { w, h } = SIZE, pad = 72, ink = '#191817', red = '#c81e1e', x0 = 300, x1 = w - pad - 90, top = Math.max(24, ...c.bars.map(b => b.value)), at = v => x0 + (x1 - x0) * Math.min(v, top) / top;
  const text = (s, x, y, max, weight, px, color = ink, align = 'left') => { const t = fit(ctx, s, max, weight, px); ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(t, x, y); };
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffc915'; ctx.fillRect(0, 0, w, 270);
  text(c.title, pad, 140, w - 2 * pad, 800, 84);
  text(c.who ? `${c.who}. ${c.sub}` : c.sub, pad, 205, w - 2 * pad, 600, 34);
  text('Weekly sets per muscle', pad, 338, w - 2 * pad, 700, 32);
  const y0 = 366, step = 50;
  ctx.fillStyle = '#fff3c4'; ctx.fillRect(at(LINES.min), y0, at(LINES.good) - at(LINES.min), step * c.bars.length);
  c.bars.forEach((b, i) => {
    const y = y0 + i * step, color = b.low ? red : ink;
    text(b.name, pad, y + 35, x0 - pad - 16, 600, 30, color);
    ctx.fillStyle = color; ctx.fillRect(x0, y + 11, Math.max(3, at(b.value) - x0), 28);
    text(String(b.value), w - pad, y + 35, 84, 700, 30, color, 'right');
  });
  const y2 = y0 + step * c.bars.length + 34;
  text('Shaded: 4 to 10 sets, where each set does the most.', pad, y2, w - 2 * pad, 500, 24, '#5c5953');
  c.lines.forEach(([k, v], i) => { const y = y2 + 66 + i * 84; text(k, pad, y, w - 2 * pad, 600, 26, '#5c5953'); text(v, pad, y + 40, w - 2 * pad, 700, 36); });
  text(c.foot, pad, h - 40, w - 2 * pad, 500, 24, '#5c5953');
}
