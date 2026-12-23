// Share card (plan section 12).
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { cardData, drawCard, fit, SIZE } from '../public/share.js'; import { audit } from '../public/engine.js'; import * as demo from '../public/demo.js'; import { now } from './helpers.mjs';
const a = audit({ workouts: demo.workouts(now), templates: demo.templates, now });
// A stand-in canvas that records what was painted. Every letter is 0.6 of the font size.
const fake = () => { const ctx = { texts: [], rects: [], font: '', measureText: s => ({ width: s.length * 0.6 * Number(ctx.font.match(/(\d+)px/)[1]) }), fillText: (s, x, y) => ctx.texts.push({ s, x, y, w: ctx.measureText(s).width, align: ctx.textAlign }), fillRect: (x, y, w, h) => ctx.rects.push([x, y, w, h]) }; return ctx; };
test('the username stays off unless it is passed in', () => {
  assert.equal(cardData(a).who, null); assert.ok(!JSON.stringify(cardData(a)).includes('jane_lifts')); assert.equal(cardData(a, { name: 'jane_lifts' }).who, 'jane_lifts');
  assert.match(cardData(a, { sample: true, name: 'jane_lifts' }).who, /made up/, 'the sample lifter never carries a real name');
});
test('the card says what the audit says', () => {
  const c = cardData(a); assert.equal(c.bars.length, 11); assert.equal(c.lines[0][1], a.fix[0].title); for (const b of c.bars) assert.equal(b.low, a.measure.muscles[b.name.toLowerCase().replace(' ', '_')].perWeek < 4);
  assert.equal(cardData({ ...a, fix: [] }).lines[0][1], 'Nothing big right now');
});
test('everything painted stays inside the image, even with long names and big numbers', () => {
  const c = cardData(a, { name: 'x'.repeat(400) }); c.lines[1][1] = 'Very Long Exercise Name '.repeat(20); c.bars[0].value = 163.5; const ctx = fake(); drawCard(ctx, c);
  for (const t of ctx.texts) { const left = t.align === 'right' ? t.x - t.w : t.x; assert.ok(left >= 0 && left + t.w <= SIZE.w && t.y > 0 && t.y < SIZE.h, JSON.stringify(t)); }
  for (const [x, y, w, h] of ctx.rects) assert.ok(x >= 0 && y >= 0 && w >= 0 && x + w <= SIZE.w && y + h <= SIZE.h); assert.ok(ctx.texts.some(t => t.s === 'Calves'));
});
test('fit shrinks first, then trims', () => { const ctx = fake(); assert.equal(fit(ctx, 'hello', 1000, 700, 40), 'hello'); assert.match(ctx.font, /40px/); assert.match(fit(ctx, 'hello there friend', 100, 700, 40), /…$/); });
test('nothing in the share code can send the image anywhere', () => {
  assert.doesNotMatch(readFileSync('public/share.js', 'utf8'), /fetch\(|XMLHttpRequest|sendBeacon|WebSocket/); const app = readFileSync('public/app.js', 'utf8'); assert.doesNotMatch(app.match(/toBlob\([^\n]*/)[0], /fetch|api\(|post\(/);
});
