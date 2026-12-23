// Small exercise icons, drawn for this app. Picked from the movement, then the muscle, then a plain dumbbell.
// Only decoration: a custom exercise can get an icon from its name and still never be judged.
import { movement } from './movements.js';

const o = (x, y, r = 2.1) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, l = (...d) => d.map(p => `<polyline points="${p}"/>`).join('');
const legs = l('12,15 9,21', '12,15 15,21'), man = o(12, 4) + l('12,7 12,15') + legs;
const ART = {
  bench: o(4, 13) + l('7,14 15,14 18,15 18,20', '3,17.5 14,17.5', '9,14 9,8') + o(9, 6, 2.6),
  incline: o(5, 7) + l('7,10 12,16 17,16 17,21', '4,12 9,19', '8,11 13,8') + o(15, 6, 2.6),
  overhead: o(12, 8.5) + l('12,11.5 12,16', '12,16 9,21.5', '12,16 15,21.5', '12,12 7,10 7,4', '12,12 17,10 17,4', '3,4 21,4'),
  pulldown: o(12, 7.5) + l('4,3 20,3', '7,3 8,9 12,12 16,9 17,3', '12,12 12,17', '8,21.5 9,17 15,17 16,21.5'),
  row: o(7, 5) + l('7,8 7,17 14,17 16,21', '7,10 10,14 14,12', '14,9.5 14,14.5', '14,12 22,12'),
  fly: man + '<path d="M4 6q1 6 8 3q7 3 8-3"/>',
  raise: man + l('4,9 20,9', '4,7 4,11', '20,7 20,11'),
  curl: o(10, 4) + l('10,7 10,15', '10,15 7.5,21', '10,15 12.5,21', '10,8 11,13 17,10', '17,7 17,13'),
  triceps: o(9, 4) + l('9,7 9,15', '9,15 6.5,21', '9,15 11.5,21', '9,8 9,12 15,14', '17,2 17,14', '14,14 19,14'),
  squat: o(10, 4) + l('9,7 6,14 14,14 12,21 16,21') + o(13, 8, 2.5),
  legpress: o(4, 7) + l('5,10 8,17 13,10 18,12', '19,5 19,18', '3,13 6,20'),
  lunge: o(11, 4) + l('11,7 11,13 16,14 16,21', '11,13 8,18 3,20'),
  hinge: o(4, 7) + l('7,8 15,10 14,21', '8,9 8,14') + o(8, 17.5, 3),
  thrust: o(4, 11) + l('7,12 13,11 18,12 18,20', '3,17 8,17', '13,11 13,9') + o(13, 6.5, 2.5),
  legext: o(8, 4) + l('8,7 8,14 14,14 20,10', '5,17.5 13,17.5', '9,17.5 9,21'),
  legcurl: o(3.6, 12) + l('7,13 15,13 18,6', '4,16.5 15,16.5', '9,16.5 9,21'),
  calf: o(9, 4) + l('9,7 9,17 13,19', '10,21.5 18,21.5', '18,15 18,7', '15.5,9.5 18,7 20.5,9.5'),
  core: o(5, 10) + l('6,13 12,18 16,12 20,18', '3,21 21,21'),
  shrug: man + l('7,16 7,10 12,8.5 17,10 17,16', '5,16 9,16', '15,16 19,16'),
  cardio: l('2,12 7,12 10,5 14,19 17,12 22,12'),
  dumbbell: l('8,12 16,12', '7,7 7,17', '17,7 17,17', '3.5,9.5 3.5,14.5', '20.5,9.5 20.5,14.5'),
};
const PATTERN = { horizontal_press: 'bench', decline_press: 'bench', incline_press: 'incline', vertical_press: 'overhead', vertical_pull: 'pulldown', shoulder_extension: 'pulldown', row: 'row', upright_row: 'shrug', shrug: 'shrug', fly: 'fly', reverse_fly: 'raise', lateral_raise: 'raise', front_raise: 'raise',
  elbow_flexion: 'curl', wrist: 'curl', elbow_extension: 'triceps', dip: 'triceps', squat: 'squat', leg_press: 'legpress', lunge: 'lunge', hinge: 'hinge', back_extension: 'hinge', hip_extension: 'thrust', knee_extension: 'legext', knee_flexion: 'legcurl', ankle_extension: 'calf', ankle_flexion: 'calf',
  hip_flexion: 'core', spine_flexion: 'core', anti_extension: 'core', anti_rotation: 'core', anti_side_bend: 'core', rotation: 'core', side_bend: 'core' };
const MUSCLE = { chest: 'bench', shoulders: 'overhead', lats: 'pulldown', upper_back: 'row', traps: 'shrug', biceps: 'curl', forearms: 'curl', triceps: 'triceps', quadriceps: 'squat', hamstrings: 'legcurl', glutes: 'thrust', calves: 'calf', abdominals: 'core', lower_back: 'hinge', cardio: 'cardio' };

export const iconName = (title, muscle) => (muscle === 'cardio' ? 'cardio' : PATTERN[movement({ title }).pattern]) ?? (Object.hasOwn(MUSCLE, muscle ?? "") ? MUSCLE[muscle] : null) ?? 'dumbbell';
export const icon = (title, muscle) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ART[iconName(title, muscle)]}</svg>`;
export const ICONS = Object.keys(ART);
