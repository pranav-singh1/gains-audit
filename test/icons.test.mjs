import test from 'node:test'; import assert from 'node:assert/strict';
import { icon, iconName, ICONS } from '../public/icons.js';
import { sessions, routineLog } from '../public/log.js'; import { measure } from '../public/engine.js';
import * as demo from '../public/demo.js'; import { now } from './helpers.mjs';

test('icons follow the movement, then the muscle, then a dumbbell', () => {
  for (const [t, m, want] of [['Bench Press (Barbell)', 'chest', 'bench'], ['Incline Bench Press (Dumbbell)', 'chest', 'incline'], ['Lat Pulldown (Cable)', 'lats', 'pulldown'], ['Squat (Barbell)', 'quadriceps', 'squat'], ['Hip Thrust', 'glutes', 'thrust'], ['Leg Extension pin loaded', 'quadriceps', 'legext'], ['Leg Curl', 'hamstrings', 'legcurl'], ['Rear Delt Reverse Fly (Cable)', 'shoulders', 'raise'], ['Treadmill', 'cardio', 'cardio'], ['Gym Special 3000', 'biceps', 'curl'], ['Gym Special 3000', 'other', 'dumbbell'], [undefined, undefined, 'dumbbell']])
    assert.equal(iconName(t, m), want, t);
});
test('every icon draws, and nothing from the title ends up in it', () => {
  for (const t of demo.templates) assert.ok(ICONS.includes(iconName(t.title, t.primary_muscle_group)), t.title);
  const s = icon('<img src=x onerror=alert(1)>', 'constructor'); assert.match(s, /^<svg.*<\/svg>$/); assert.doesNotMatch(s, /img|undefined|function/);
});
test('each saved routine shows how often and when it was last done', () => {
  const workouts = demo.workouts(now), days = sessions({ workouts, templates: demo.templates, measured: measure({ workouts, templates: demo.templates, now }) }), rs = routineLog([...demo.routines, null, { id: 'x', title: 'Unused' }], days);
  assert.equal(rs.length, 5); assert.equal(rs.slice(0, 4).reduce((s, r) => s + r.times, 0), days.length);
  assert.ok(rs[0].last <= now); assert.deepEqual(rs[4], { title: 'Unused', exercises: 0, times: 0, last: null });
});
