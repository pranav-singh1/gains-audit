// Written from general knowledge of common Hevy style titles, not copied from the real library (that needs a login).
// Guesses worth a second look are listed in docs/REVIEW.md.
import test from 'node:test'; import assert from 'node:assert/strict';
import { movement, equipment } from '../public/movements.js';
const t = (title, o = {}) => ({ id: title, title, is_custom: false, ...o });
// key: titles, separated by |
const MAP = {
  'chest:flat-press': 'Bench Press (Barbell)|Bench Press (Dumbbell)|Bench Press (Smith Machine)|Bench Press (Cable)|Bench Press (Kettlebell)|Bench Press - Wide Grip (Barbell)|Paused Bench Press (Barbell)|Larsen Bench Press (Barbell)|Feet Up Bench Press (Barbell)|Spoto Bench Press (Barbell)|Single Arm Bench Press (Dumbbell)|Chest Press (Machine)|Chest Press (Band)|Chest Press (Cable)|Iso-Lateral Chest Press (Machine)|Single Arm Chest Press (Machine)|Seated Chest Press (Machine)|Lying Chest Press (Machine)|Push Up|Push Up (Weighted)|Push Up - Knees|Push-Up|Press Up|Ring Push Up|Archer Push Up|Wide Push Up|One Arm Push Up|Push Up (Assisted)|Deficit Push Up|Hex Press (Dumbbell)|Squeeze Press (Dumbbell)',
  'chest:incline-press': 'Incline Bench Press (Barbell)|Incline Bench Press (Dumbbell)|Incline Bench Press (Smith Machine)|Incline Chest Press (Machine)|Incline Press (Cable)|Iso-Lateral Incline Press (Machine)|Single Arm Incline Bench Press (Dumbbell)|Low Incline Bench Press (Dumbbell)|Chest Press - Incline (Machine)|Decline Push Up|Feet Elevated Push Up|Incline Bench Press (Band)',
  'chest:decline-press': 'Decline Bench Press (Barbell)|Decline Bench Press (Dumbbell)|Decline Bench Press (Smith Machine)|Decline Bench Press (Machine)|Decline Chest Press (Machine)|Incline Push Up|Hands Elevated Push Up',
  'chest:floor-press': 'Floor Press (Barbell)|Floor Press (Dumbbell)|Floor Press (Kettlebell)|Single Arm Floor Press (Dumbbell)|Floor Press (Smith Machine)',
  'chest:fly': 'Chest Fly (Dumbbell)|Chest Fly (Machine)|Chest Fly (Band)|Chest Fly (Suspension)|Cable Fly Crossovers|Butterfly (Pec Deck)|Pec Deck (Machine)|Pec Dec|Seated Chest Flys (Cable)|Flat Chest Flye (Dumbbell)|Single Arm Cable Crossover|Cable Crossover|Standing Cable Fly|Seated Cable Fly|Ring Fly',
  'chest:incline-fly': 'Incline Chest Fly (Dumbbell)|Incline Fly (Cable)|Low Cable Fly Crossovers|Low to High Cable Fly|Chest Fly - Incline (Cable)|Single Arm Low Cable Crossover',
  'chest:decline-fly': 'Decline Chest Fly (Dumbbell)|High to Low Cable Fly|High Cable Crossover|Decline Fly (Cable)',
  'chest:dip': 'Chest Dip|Chest Dip (Weighted)|Chest Dip (Assisted)|Ring Dips',
  'triceps:dip': 'Triceps Dip|Triceps Dip (Weighted)|Triceps Dip (Assisted)|Seated Dip Machine|Seated Dip (Machine)|Dip Machine',
  'triceps:bench-dip': 'Bench Dip|Bench Dip (Weighted)|Triceps Bench Dip',
  'triceps:close-grip-press': 'Bench Press - Close Grip (Barbell)|Close Grip Bench Press (Barbell)|Close Grip Bench Press (Smith Machine)|Close Grip Press (Dumbbell)|Diamond Push Up|Close Grip Push Up|Push Up - Close Grip|Narrow Grip Bench Press (Barbell)',
  'triceps:pushdown': 'Triceps Pushdown|Triceps Rope Pushdown|Triceps Pushdown (Band)|Single Arm Triceps Pushdown (Cable)|Reverse Grip Triceps Pushdown|Triceps Pressdown|V-Bar Pushdown (Cable)|Rope Pushdown|Triceps Press Down (Machine)|Cross Body Triceps Pushdown',
  'triceps:overhead': 'Overhead Triceps Extension (Cable)|Overhead Triceps Extension (Dumbbell)|Overhead Tricep Extension (Band)|Single Arm Overhead Triceps Extension (Dumbbell)|Seated Overhead Triceps Extension (Barbell)|Triceps Extension - Overhead (Cable)|French Press (Barbell)|Overhead Extension (EZ Bar)|Overhead Rope Extension Triceps|Triceps Extension Behind The Head (Dumbbell)',
  'triceps:lying-extension': 'Skullcrusher (Barbell)|Skullcrusher (Dumbbell)|Skull Crusher (EZ Bar)|Skullcrusher (Cable)|Lying Triceps Extension (Barbell)|Lying Triceps Extension (Dumbbell)|Triceps Extension - Lying (Band)|Incline Skullcrusher (Dumbbell)',
  'triceps:kickback': 'Triceps Kickback (Dumbbell)|Triceps Kickback (Cable)|Tricep Kickback (Band)|Single Arm Triceps Kickback (Cable)',
  'side_delts:lateral-raise': 'Lateral Raise (Dumbbell)|Lateral Raise (Cable)|Lateral Raise (Machine)|Lateral Raise (Band)|Single Arm Lateral Raise (Cable)|Single Arm Lateral Raise (Dumbbell)|Seated Lateral Raise (Dumbbell)|Leaning Lateral Raise (Dumbbell)|Standing Side Raise (Dumbbell)|Side Lateral Raise (Cable)|Lateral Raise (Kettlebell)|Incline Lateral Raise (Dumbbell)|Behind The Back Lateral Raise (Cable)|Chest Supported Lateral Raise (Dumbbell)',
  'side_delts:upright-row': 'Upright Row (Barbell)|Upright Row (Dumbbell)|Upright Row (Cable)|Upright Row (Smith Machine)|Upright Row (EZ Bar)|Upright Row (Band)|Upright Row (Kettlebell)',
  'front_delts:raise': 'Front Raise (Dumbbell)|Front Raise (Barbell)|Front Raise (Cable)|Front Raise (Band)|Plate Front Raise|Single Arm Front Raise (Cable)',
  'front_delts:vertical-press': 'Overhead Press (Barbell)|Overhead Press (Dumbbell)|Overhead Press (Smith Machine)|Shoulder Press (Dumbbell)|Shoulder Press (Machine Plates)|Seated Shoulder Press (Machine)|Seated Overhead Press (Barbell)|Seated Overhead Press (Dumbbell)|Standing Military Press (Barbell)|Arnold Press (Dumbbell)|Single Arm Shoulder Press (Dumbbell)|Single Arm Overhead Press (Kettlebell)|Strict Press (Barbell)|Z Press (Barbell)|Viking Press (Machine)|Shoulder Press (Band)|Shoulder Press (Cable)|Behind The Neck Press (Barbell)|Pike Push Up|Handstand Push Up',
  'front_delts:push-press': 'Push Press (Barbell)|Push Press (Dumbbell)|Push Press (Kettlebell)',
  'front_delts:landmine-press': 'Landmine Press|Single Arm Landmine Press (Barbell)|Half Kneeling Landmine Press',
  'rear_delts:fly': 'Rear Delt Reverse Fly (Dumbbell)|Rear Delt Reverse Fly (Machine)|Rear Delt Reverse Fly (Cable)|Reverse Fly (Dumbbell)|Reverse Fly (Band)|Reverse Pec Deck|Single Arm Rear Delt Fly (Cable)|Chest Supported Reverse Fly (Dumbbell)|Bent Over Lateral Raise (Dumbbell)|Rear Lateral Raise (Dumbbell)|Reverse Butterfly (Machine)',
  'rear_delts:face-pull': 'Face Pull|Face Pull (Cable)|Face Pull (Band)|Seated Face Pull (Cable)',
  'rear_delts:row': 'Rear Delt Row (Dumbbell)|Rear Delt Row (Barbell)|Rear Delt Row (Cable)',
  'lats:vertical-pull': 'Pull Up|Pull Up (Weighted)|Pull Up (Assisted)|Pull Up (Band)|Wide Pull Up|Neutral Grip Pull Up|Chin Up|Chin Up (Weighted)|Chin Up (Assisted)|Pull-Up|Ring Pull Up|Kipping Pull Up|Lat Pulldown (Cable)|Lat Pulldown (Machine)|Lat Pulldown (Band)|Lat Pulldown - Close Grip (Cable)|Reverse Grip Lat Pulldown (Cable)|Single Arm Lat Pulldown|Iso-Lateral Lat Pulldown (Machine)|Wide Grip Lat Pulldown (Cable)|Neutral Grip Lat Pulldown (Cable)|V-Bar Pulldown (Cable)|Half Kneeling Lat Pulldown',
  'lats:straight-arm': 'Straight Arm Lat Pulldown (Cable)|Rope Straight Arm Pulldown|Straight Arm Pulldown (Band)|Stiff Arm Pulldown (Cable)|Pullover (Machine)|Cable Pullover|Lat Prayer (Cable)',
  'upper_back:row': 'Bent Over Row (Barbell)|Bent Over Row (Dumbbell)|Bent Over Row (Smith Machine)|Bent Over Row (Band)|Dumbbell Row|Single Arm Dumbbell Row|Seated Cable Row - V Grip (Cable)|Seated Cable Row - Bar Grip|Seated Cable Row - Bar Wide Grip|Seated Row (Machine)|Iso-Lateral Row (Machine)|Iso-Lateral Low Row|T Bar Row|Landmine Row|Chest Supported Row (Machine)|Chest Supported Incline Row (Dumbbell)|Incline Bench Row (Dumbbell)|Seal Row (Barbell)|Pendlay Row (Barbell)|Meadows Rows (Barbell)|Inverted Row|Ring Row|Gorilla Row (Kettlebell)|Single Arm Cable Row|Yates Row (Barbell)|Kroc Row (Dumbbell)|Row (Band)|Bent Over Row (Kettlebell)|TRX Row (Suspension)|Low Row (Suspension)|Table Row',
  'upper_back:high-row': 'Iso-Lateral High Row (Machine)|High Row (Cable)|Single Arm High Row (Cable)',
  'traps:shrug': 'Shrug (Barbell)|Shrug (Dumbbell)|Shrug (Smith Machine)|Shrug (Cable)|Shrug (Machine)|Trap Bar Shrug|Behind The Back Shrug (Barbell)|Shrug (Kettlebell)',
  'biceps:curl': 'Bicep Curl (Barbell)|Bicep Curl (Dumbbell)|Bicep Curl (Cable)|Bicep Curl (Machine)|Bicep Curl (Band)|Bicep Curl (Suspension)|EZ Bar Biceps Curl|Single Arm Curl (Cable)|Drag Curl|Barbell Curl|Dumbbell Curl|Seated Bicep Curl (Dumbbell)|21s Bicep Curl|Alternating Bicep Curl (Dumbbell)|Bicep Curl (Kettlebell)|Rope Cable Curl|Standing Curl (EZ Bar)',
  'biceps:hammer-curl': 'Hammer Curl (Dumbbell)|Hammer Curl (Cable)|Hammer Curl (Band)|Cross Body Hammer Curl|Rope Hammer Curl (Cable)|Seated Hammer Curl (Dumbbell)|Single Arm Hammer Curl (Kettlebell)|Hammer Preacher Curl (Dumbbell)',
  'biceps:preacher-curl': 'Preacher Curl (Barbell)|Preacher Curl (Dumbbell)|Preacher Curl (Machine)|Preacher Curl (Cable)|Preacher Curl (EZ Bar)|Single Arm Preacher Curl (Dumbbell)|Scott Curl (EZ Bar)',
  'biceps:incline-curl': 'Seated Incline Curl (Dumbbell)|Incline Curl (Dumbbell)|Bayesian Curl (Cable)|Behind the Back Bicep Curl (Cable)|Incline Bicep Curl (Cable)',
  'biceps:spider-curl': 'Spider Curl (Barbell)|Spider Curl (Dumbbell)|Spider Curl (EZ Bar)',
  'biceps:concentration-curl': 'Concentration Curl|Concentration Curl (Dumbbell)|Concentration Curl (Cable)',
  'forearms:reverse-curl': 'Reverse Curl (Barbell)|Reverse Curl (Dumbbell)|Reverse Curl (Cable)|Reverse Curl (EZ Bar)|Reverse Grip Bicep Curl (Barbell)',
  'forearms:wrist-curl': 'Seated Palms Up Wrist Curl|Wrist Curl (Barbell)|Wrist Curl (Dumbbell)|Behind the Back Wrist Curl (Barbell)|Behind the Back Bicep Wrist Curl (Barbell)',
  'forearms:wrist-extension': 'Reverse Wrist Curl (Barbell)|Reverse Wrist Curl (Dumbbell)|Wrist Extension (Dumbbell)',
  'quads:squat': 'Squat (Barbell)|Squat (Smith Machine)|Squat (Dumbbell)|Squat (Bodyweight)|Squat (Kettlebell)|Squat (Band)|Squat (Machine)|Squat (Suspension)|Front Squat|Front Squat (Barbell)|Front Squat (Smith Machine)|Goblet Squat|Goblet Squat (Kettlebell)|Box Squat (Barbell)|Pause Squat (Barbell)|Belt Squat (Machine)|High Bar Squat (Barbell)|Low Bar Squat (Barbell)|Safety Bar Squat|Full Squat|Air Squat|Landmine Squat|Heel Elevated Goblet Squat',
  'quads:hack-squat': 'Hack Squat (Machine)|Hack Squat|Pendulum Squat (Machine)|V Squat (Machine)|Hack Squat (Barbell)|Single Leg Hack Squat (Machine)',
  'quads:wide-squat': 'Sumo Squat (Dumbbell)|Sumo Squat (Kettlebell)|Sumo Squat (Barbell)|Plie Squat (Dumbbell)',
  'quads:pistol-squat': 'Pistol Squat|Assisted Pistol Squats|Single Leg Squat|Pistol Squat (Suspension)',
  'quads:split-squat': 'Bulgarian Split Squat|Bulgarian Split Squat (Dumbbell)|Bulgarian Split Squat (Barbell)|Bulgarian Split Squat (Smith Machine)|Split Squat (Dumbbell)|Split Squat (Barbell)|Split Squat (Bodyweight)|Rear Foot Elevated Split Squat',
  'quads:lunge': 'Lunge|Lunge (Dumbbell)|Lunge (Barbell)|Lunge (Smith Machine)|Walking Lunge|Walking Lunge (Dumbbell)|Walking Lunge (Barbell)|Reverse Lunge|Reverse Lunge (Dumbbell)|Reverse Lunge (Barbell)|Reverse Lunge (Smith Machine)|Lunge (Kettlebell)|Deficit Reverse Lunge (Dumbbell)',
  'quads:side-lunge': 'Lateral Lunge|Side Lunge (Dumbbell)|Lateral Squat|Cossack Squat',
  'quads:step-up': 'Step Up|Dumbbell Step Up|Step Up (Barbell)|Lateral Step Up',
  'quads:leg-press': 'Leg Press (Machine)|Leg Press Horizontal (Machine)|Single Leg Press (Machine)|Single Leg Leg Press|Leg Press (Band)|Vertical Leg Press|Seated Leg Press (Machine)',
  'quads:extension': 'Leg Extension (Machine)|Single Leg Extensions|Leg Extension (Band)|Leg Extension (Cable)|Single Leg Leg Extension (Machine)|Seated Leg Extension',
  'quads:sissy-squat': 'Sissy Squat|Sissy Squat (Weighted)|Sissy Squat (Machine)',
  'quads:reverse-nordic': 'Reverse Nordic|Reverse Nordic Curl',
  'hamstrings:lying-curl': 'Lying Leg Curl (Machine)|Single Leg Lying Leg Curl (Machine)|Prone Leg Curl (Machine)|Lying Leg Curl (Cable)|Lying Leg Curl (Dumbbell)|Leg Curl - Lying (Band)',
  'hamstrings:seated-curl': 'Seated Leg Curl (Machine)|Single Leg Seated Leg Curl (Machine)|Leg Curl - Seated (Cable)|Seated Hamstring Curl|Seated Leg Curl (Band)',
  'hamstrings:standing-curl': 'Standing Leg Curl|Standing Leg Curls (Machine)|Standing Leg Curl (Cable)',
  'hamstrings:floor-curl': 'Swiss Ball Leg Curl|Slider Leg Curl|Leg Curl (Suspension)|Sliding Hamstring Curl',
  'hamstrings:nordic': 'Nordic Hamstrings Curls|Nordic Curl|Nordic Hamstring Curl (Assisted)|Glute Ham Raise|GHR',
  'hamstrings:hinge': 'Romanian Deadlift (Barbell)|Romanian Deadlift (Dumbbell)|Romanian Deadlift (Smith Machine)|Romanian Deadlift (Kettlebell)|Single Leg Romanian Deadlift (Dumbbell)|Single Leg Romanian Deadlift (Barbell)|Straight Leg Deadlift|Stiff Leg Deadlift (Barbell)|Stiff Leg Deadlift (Dumbbell)|RDL (Cable)|B-Stance RDL (Dumbbell)',
  'hamstrings:good-morning': 'Good Morning (Barbell)|Good Morning (Band)|Good Morning (Smith Machine)|Seated Good Morning (Barbell)',
  'back:deadlift': 'Deadlift (Barbell)|Deadlift (Dumbbell)|Deadlift (Smith Machine)|Deadlift (Kettlebell)|Deadlift (Band)|Deficit Deadlift (Barbell)|Pause Deadlift (Barbell)',
  'back:sumo-deadlift': 'Sumo Deadlift|Sumo Deadlift (Barbell)|Sumo Deadlift (Kettlebell)|Sumo Deadlift (Dumbbell)',
  'back:trap-bar-deadlift': 'Deadlift (Trap bar)|Trap Bar Deadlift|Hex Bar Deadlift',
  'back:rack-pull': 'Rack Pull|Rack Pull (Barbell)|Block Pull (Barbell)|Rack Pull (Smith Machine)',
  'lower_back:extension': 'Back Extension (Hyperextension)|Back Extension (Machine)|Back Extension (Weighted Hyperextension)|Hyperextension|Superman|45 Degree Back Extension',
  'glutes:hip-thrust': 'Hip Thrust|Hip Thrust (Barbell)|Hip Thrust (Machine)|Hip Thrust (Smith Machine)|Hip Thrust (Dumbbell)|Single Leg Hip Thrust|Single Leg Hip Thrust (Dumbbell)|Glute Bridge|Glute Bridge (Barbell)|Single Leg Glute Bridge|Glute Bridge (Band)|Frog Pumps (Dumbbell)',
  'glutes:kickback': 'Glute Kickback (Machine)|Glute Kickback on Floor|Cable Kickback|Standing Cable Glute Kickbacks|Rear Kick Hip Extension (Machine)|Donkey Kicks',
  'glutes:pull-through': 'Cable Pull Through|Pull Through (Band)',
  'glutes:reverse-hyper': 'Reverse Hyperextension|Reverse Hyper (Machine)',
  'glutes:abduction': 'Hip Abduction (Machine)|Hip Abduction (Cable)|Hip Abduction (Band)|Clamshell|Clamshell (Band)|Lateral Band Walks|Fire Hydrants|Lateral Leg Raises|Side Leg Raise|Side Lying Leg Raise|Side-Lying Leg Raise (Weighted)|Lying Side Leg Raise|Side Leg Lift',
  'adductors:adduction': 'Hip Adduction (Machine)|Hip Adduction (Cable)|Copenhagen Plank|Adductor (Machine)',
  'calves:straight-knee': 'Standing Calf Raise|Standing Calf Raise (Machine)|Standing Calf Raise (Dumbbell)|Standing Calf Raise (Barbell)|Standing Calf Raise (Smith)|Single Leg Standing Calf Raise|Single Leg Standing Calf Raise (Dumbbell)|Calf Press (Machine)|Calf Extension (Machine)|Donkey Calf Raise|Leg Press Calf Raise|Calf Raise (Bodyweight)|Single Leg Calf Raise|Calf Press on Leg Press',
  'calves:seated': 'Seated Calf Raise|Seated Calf Raise (Machine)|Seated Calf Raise (Dumbbell)|Seated Calf Raise (Barbell)|Calf Raise - Seated (Plate Loaded)',
  'shins:tibialis': 'Tibialis Raise|Tibialis Raise (Machine)|Toe Raise',
  'abs:crunch': 'Crunch|Crunch (Machine)|Crunch (Weighted)|Cable Crunch|Decline Crunch|Decline Crunch (Weighted)|Sit Up|Sit Up (Weighted)|Decline Sit Up|Ab Crunch (Machine)|Curl Up|Swiss Ball Crunch',
  'abs:leg-raise': 'Hanging Leg Raise|Hanging Knee Raise|Lying Leg Raise|Knee Raise Parallel Bars|Leg Raise Parallel Bars|Lying Knee Raise|Reverse Crunch|Toes to Bar|Captains Chair Leg Raise|Knees to Chest|Hanging Side Leg Raise|Lying Leg Raise (Weighted)|Lying Leg Lift',
  'abs:plank': 'Plank|Plank (Weighted)|RKC Plank|Reverse Plank',
  'abs:side-plank': 'Side Plank|Side Plank (Weighted)',
  'abs:rollout': 'Ab Wheel|Ab Wheel Rollout|Barbell Rollout|Swiss Ball Rollout|Ring Rollout',
  'abs:twist': 'Russian Twist (Bodyweight)|Russian Twist (Weighted)|Cable Twist (Down to up)|Cable Twist (Up to down)|Torso Rotation (Machine)|Bicycle Crunch|Bicycle Crunch Raised Legs|Oblique Crunch|Landmine Twist',
  'abs:side-bend': 'Side Bend (Dumbbell)|Side Bend (Cable)|Side Bend (Plate)',
  'abs:anti-rotation': 'Pallof Press (Cable)|Pallof Press (Band)|Cable Core Palloff',
  'abs:dead-bug': 'Dead Bug|Dead Bug (Weighted)',
  'abs:v-up': 'V Up|V Ups|Jackknife Sit Up',
};
const UNKNOWN = 'Thruster (Barbell)|Thruster (Kettlebell)|Burpee|Burpee Over the Bar|Clean and Jerk (Barbell)|Clean and Press (Barbell)|Clean and Press (Dumbbell)|Hang Clean (Barbell)|Power Clean|Snatch (Barbell)|Hang Snatch (Barbell)|Power Snatch (Barbell)|Turkish Get Up|Kettlebell Swing|Muscle Up|Farmers Walk|Dead Hang|Wall Sit|L-Sit Hold|Jump Squat|Box Jump|Jumping Lunge|Jumping Jack|Mountain Climber|Rowing Machine|Battle Ropes|Sled Push|Squat to Press (Dumbbell)|Curl to Press (Dumbbell)|Squat and Row (Cable)|Renegade Row (Dumbbell)|Overhead Squat|Zercher Squat|Zottman Curl (Dumbbell)|Svend Press|JM Press (Barbell)|Reverse Grip Bench Press (Barbell)|Curtsy Lunge (Dumbbell)|Leg Curl (Machine)|Triceps Extension (Cable)|Triceps Extension (Dumbbell)|Triceps Extension (Machine)|Pullover (Dumbbell)|Dips|Kickback (Dumbbell)|Neck Curl (Weighted)|Lying Neck Extension|Running|Cycling|Elliptical Trainer|Yoga|Stretching|Around The World|Press (Machine)|Gripper|Wrist Roller|Warm Up|Isometric Curl Hold'.split('|');

const rows = Object.entries(MAP).flatMap(([key, s]) => s.split('|').map(title => [title, key]));
test('the table covers 400+ different titles', () => { assert.ok(rows.length >= 400, String(rows.length)); assert.equal(new Set(rows.map(r => r[0])).size, rows.length, 'a title is listed twice'); });
test('every common title maps to the expected movement', () => {
  const wrong = rows.map(([title, key]) => [title, key, movement(t(title)).key]).filter(([, a, b]) => a !== b).map(r => r.join(' / '));
  assert.deepEqual(wrong, []);
});
test('unclear, mixed and non lifting titles are left alone', () => assert.deepEqual(UNKNOWN.filter(x => movement(t(x)).known), []));
test('custom exercises are never known, even with a familiar name', () => { for (const [title] of rows) assert.equal(movement(t(title, { is_custom: true })).known, false); });
test('case, punctuation and odd input are safe', () => {
  assert.equal(movement(t('BENCH PRESS (barbell)')).key, 'chest:flat-press'); assert.equal(movement(t('Pull-up')).key, movement(t('Pull Up')).key);
  for (const x of [null, undefined, {}, t(null), t(''), t(42), t('   '), t('💪')]) assert.equal(movement(x).known, false);
});
test('the regions behind the gap tips are where they should be', () => {
  const has = (title, r) => movement(t(title)).regions.includes(r);
  assert.ok(has('Triceps Pushdown', 'triceps_long')); assert.ok(!has('Close Grip Bench Press (Barbell)', 'triceps_long')); assert.ok(!has('Triceps Dip', 'triceps_long'));
  assert.ok(has('Standing Calf Raise', 'gastroc')); assert.ok(!has('Seated Calf Raise', 'gastroc')); assert.ok(has('Seated Calf Raise', 'soleus'));
  assert.ok(has('Incline Chest Fly (Dumbbell)', 'chest_upper')); assert.ok(!has('Bench Press (Barbell)', 'chest_upper')); assert.ok(has('Leg Extension (Machine)', 'rectus_femoris'));
});
test('equipment comes from the brackets', () => { assert.equal(equipment('Squat (Smith Machine)'), 'smith machine'); assert.equal(equipment('Pull Up'), 'none'); });
