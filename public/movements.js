// What each exercise does, worked out from its Hevy title. Rules run top to bottom and the first match wins.
// Anything unclear, and every custom exercise, comes back as known: false and never gets judged.

// These mix several jobs, hold still, or don't say which version they are.
const SKIP = [
  /\b(thrusters?|burpees?|cleans?|snatch(es)?|jerks?|complex|turkish|get ups?|man ?makers?|renegade|swings?|muscle ups?|wood ?chop\w*|sled|climb\w*|carry|carries|farmers?|jump\w*|jacks?|sprints?|stretch\w*|warm ?ups?|neck (curl|extension|flexion|harness)|rowing|rower|erg)\b/,
  /\b(holds?|isometric|static|hang|wall sit|l sit)\b/,
  /(?<!low |high |up |down )\b(to|and|into|plus|with)\b.*\b(press|curls?|rows?|raises?|squats?|lunges?|fly|extensions?)\b/,
  /\b(zottman|svend|jm press|overhead squat|zercher|curtsy|reverse grip (bench|chest)|around the world)\b/,
];
// Titles without case or punctuation, so "Pull-Apart" and "pull apart" match the same rules.
export const plain = title => String(title ?? '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// Rear delt work, shared with the set counter in engine.js so the two always agree. A reverse grip fly is still a chest fly.
export const REAR_FLY = /rear delt|rear lateral|rear lat raise|bent over lateral|bent over.*\blat(eral)? raise|\breverse (?!grip).*\b(fly|flys|flye|flies|flyes|pec|butterfly)\b|\b(fly|flys|flye|flies|flyes|pec deck|butterfly) reverse\b(?! grip)/;
export const REAR = new RegExp(`${REAR_FLY.source}|face pull|pull ?aparts?`);
const R = (re, key, pattern, ...regions) => ({ re, key, pattern, regions });
const RULES = [
  // Forearms, then leg curls, before anything that just says "curl"
  R(/reverse.*wrist|wrist.*(extension|reverse)|behind.*back.*wrist.*extension/, 'forearms:wrist-extension', 'wrist', 'forearm_extensors'),
  R(/wrist curl/, 'forearms:wrist-curl', 'wrist', 'forearm_flexors'),
  R(/reverse nordic/, 'quads:reverse-nordic', 'knee_extension', 'rectus_femoris', 'vasti'),
  R(/nordic|glute ham raise|\bghr\b/, 'hamstrings:nordic', 'knee_flexion', 'hamstrings_knee'),
  R(/(lying|prone).*(leg|hamstring) curl|(leg|hamstring) curl.*(lying|prone)/, 'hamstrings:lying-curl', 'knee_flexion', 'hamstrings_knee'),
  R(/seated.*(leg|hamstring) curl|(leg|hamstring) curl.*seated/, 'hamstrings:seated-curl', 'knee_flexion', 'hamstrings_knee', 'hamstrings_stretched'),
  R(/standing.*(leg|hamstring) curl|(leg|hamstring) curl.*standing/, 'hamstrings:standing-curl', 'knee_flexion', 'hamstrings_knee'),
  R(/(ball|slider|sliding|floor|trx|suspension).*(leg|hamstring) curl|(leg|hamstring) curl.*(ball|slider|trx|suspension)/, 'hamstrings:floor-curl', 'knee_flexion', 'hamstrings_knee'),
  R(/(leg|hamstring|ham) curl/, null), // seated or lying? The title doesn't say.
  // Calves
  R(/tibialis|toe raise/, 'shins:tibialis', 'ankle_flexion', 'tibialis'),
  R(/seated.*(calf|calves)|(calf|calves).*seated/, 'calves:seated', 'ankle_extension', 'soleus'),
  R(/(calf|calves)/, 'calves:straight-knee', 'ankle_extension', 'gastroc', 'soleus'),
  // Triceps
  R(/overhead.*tricep|tricep.*overhead|overhead (cable |dumbbell |rope )?extension|french press|tricep.*behind (the )?(head|neck)/, 'triceps:overhead', 'elbow_extension', 'triceps_long', 'triceps_lateral', 'triceps_stretched'),
  R(/skull ?crusher|lying.*tricep|tricep.*lying|nose ?breaker/, 'triceps:lying-extension', 'elbow_extension', 'triceps_long', 'triceps_stretched'),
  R(/straight arm|stiff arm|lat prayer|pull ?over (machine|cable)|(machine|cable) pull ?over/, 'lats:straight-arm', 'shoulder_extension', 'lats'),
  R(/push ?down|press ?down/, 'triceps:pushdown', 'elbow_extension', 'triceps_long', 'triceps_lateral'),
  R(/tricep.*kick ?back|kick ?back.*tricep/, 'triceps:kickback', 'elbow_extension', 'triceps_long', 'triceps_lateral'),
  R(/tricep.*extension/, null), // overhead or arms down? The title doesn't say.
  R(/(close grip|narrow grip).*(bench|press|push ?up)|(bench|push ?up).*(close|narrow) grip|diamond push ?up/, 'triceps:close-grip-press', 'horizontal_press', 'triceps_lateral', 'chest_mid'),
  R(/bench dip|tricep.*bench dip/, 'triceps:bench-dip', 'dip', 'triceps_lateral'),
  R(/tricep.*dip|dip.*tricep|seated dip|dip machine/, 'triceps:dip', 'dip', 'triceps_lateral', 'chest_lower'),
  R(/chest dip|ring dip/, 'chest:dip', 'dip', 'chest_lower', 'triceps_lateral'),
  // Rear and side delts before flys, rows and raises
  R(/rear delt.*row|rear delt row/, 'rear_delts:row', 'row', 'delts_rear'),
  R(/face pull/, 'rear_delts:face-pull', 'row', 'delts_rear', 'traps_mid'),
  R(/pull ?aparts?/, 'rear_delts:pull-apart', 'reverse_fly', 'delts_rear', 'traps_mid'),
  R(REAR_FLY, 'rear_delts:fly', 'reverse_fly', 'delts_rear'),
  R(/upright row/, 'side_delts:upright-row', 'upright_row', 'delts_side', 'traps_upper'),
  R(/lateral raise|side raise|side lateral|\blat raise/, 'side_delts:lateral-raise', 'lateral_raise', 'delts_side'),
  R(/front raise/, 'front_delts:raise', 'front_raise', 'delts_front'),
  // Glutes and hips
  R(/hip thrust|glute bridge|hip bridge|frog pump/, 'glutes:hip-thrust', 'hip_extension', 'glutes_max'),
  R(/reverse hyper/, 'glutes:reverse-hyper', 'hip_extension', 'glutes_max', 'hamstrings_hip'),
  R(/pull through/, 'glutes:pull-through', 'hinge', 'glutes_max', 'hamstrings_hip'),
  R(/(glute|donkey|cable|leg|hip) kick ?back|hip extension|donkey kick/, 'glutes:kickback', 'hip_extension', 'glutes_max'),
  // Lateral, side and side lying leg raises. Hanging ones are ab work, so they fall through.
  R(/^(?!.*(hanging|parallel bars|captain)).*\b(lateral|side)( lying)? leg (raise|lift)/, 'glutes:abduction', 'hip_abduction', 'glutes_med'),
  R(/abduction|abductor|clam ?shell|lateral (band )?walk|monster walk|fire hydrant/, 'glutes:abduction', 'hip_abduction', 'glutes_med'),
  R(/adduction|adductor|copenhagen/, 'adductors:adduction', 'hip_adduction', 'adductors'),
  // Hinges and lower back
  R(/romanian|\brdl\b|(stiff|straight) leg/, 'hamstrings:hinge', 'hinge', 'hamstrings_hip', 'glutes_max'),
  R(/good morning/, 'hamstrings:good-morning', 'hinge', 'hamstrings_hip', 'lower_back'),
  R(/rack pull|block pull/, 'back:rack-pull', 'hinge', 'lower_back', 'traps_upper'),
  R(/sumo.*deadlift|deadlift.*sumo/, 'back:sumo-deadlift', 'hinge', 'glutes_max', 'quads_all'),
  R(/(trap|hex) bar.*deadlift|deadlift.*(trap|hex) bar/, 'back:trap-bar-deadlift', 'hinge', 'glutes_max', 'quads_all'),
  R(/deadlift/, 'back:deadlift', 'hinge', 'glutes_max', 'hamstrings_hip', 'lower_back'),
  R(/back extension|hyper ?extension|superman/, 'lower_back:extension', 'back_extension', 'lower_back'),
  // Quads
  R(/leg extension|knee extension/, 'quads:extension', 'knee_extension', 'rectus_femoris', 'vasti'),
  R(/sissy squat/, 'quads:sissy-squat', 'knee_extension', 'rectus_femoris', 'vasti'),
  R(/leg press/, 'quads:leg-press', 'leg_press', 'vasti', 'glutes_max'),
  R(/split squat|bulgarian/, 'quads:split-squat', 'lunge', 'vasti', 'glutes_max'),
  R(/(lateral|side|cossack) (lunge|squat)/, 'quads:side-lunge', 'lunge', 'vasti', 'adductors'),
  R(/lunge/, 'quads:lunge', 'lunge', 'vasti', 'glutes_max'),
  R(/step ?up/, 'quads:step-up', 'lunge', 'vasti', 'glutes_max'),
  R(/pistol|single leg squat|one leg(ged)? squat/, 'quads:pistol-squat', 'squat', 'vasti', 'glutes_max'),
  R(/(hack|pendulum|v) squat/, 'quads:hack-squat', 'squat', 'vasti', 'glutes_max'),
  R(/sumo squat|plie squat|wide stance squat/, 'quads:wide-squat', 'squat', 'vasti', 'adductors', 'glutes_max'),
  R(/squat/, 'quads:squat', 'squat', 'vasti', 'glutes_max'),
  // Abs
  R(/reverse crunch|(leg|knee) raise|toes? to bar|knees? to (chest|elbows?)|captains? chair|leg lift/, 'abs:leg-raise', 'hip_flexion', 'abs_front', 'hip_flexors'),
  R(/side plank/, 'abs:side-plank', 'anti_side_bend', 'obliques'),
  R(/plank/, 'abs:plank', 'anti_extension', 'abs_front'),
  R(/ab (wheel|roller)|roll ?out/, 'abs:rollout', 'anti_extension', 'abs_front'),
  R(/dead ?bug/, 'abs:dead-bug', 'anti_extension', 'abs_front'),
  R(/pall?of|anti rotation/, 'abs:anti-rotation', 'anti_rotation', 'obliques'),
  R(/twist|torso rotation|bicycle crunch|oblique crunch/, 'abs:twist', 'rotation', 'obliques'),
  R(/side bend/, 'abs:side-bend', 'side_bend', 'obliques'),
  R(/\bv ups?\b|jack ?knife/, 'abs:v-up', 'spine_flexion', 'abs_front', 'hip_flexors'),
  R(/crunch|sit ?ups?|curl ups?/, 'abs:crunch', 'spine_flexion', 'abs_front'),
  // Curls
  R(/reverse.*curl|curl.*(reverse|overhand)/, 'forearms:reverse-curl', 'elbow_flexion', 'brachioradialis', 'brachialis'),
  R(/hammer.*curl|curl.*(hammer|neutral grip)/, 'biceps:hammer-curl', 'elbow_flexion', 'brachioradialis', 'brachialis'),
  R(/preacher|scott curl/, 'biceps:preacher-curl', 'elbow_flexion', 'brachialis', 'brachioradialis'),
  R(/spider curl/, 'biceps:spider-curl', 'elbow_flexion', 'biceps'),
  R(/concentration curl/, 'biceps:concentration-curl', 'elbow_flexion', 'biceps'),
  R(/incline.*curl|curl.*incline|bayesian|behind (the )?back.*curl/, 'biceps:incline-curl', 'elbow_flexion', 'biceps'),
  R(/(bicep|barbell|dumbbell|ez bar|cable|machine|drag|kettlebell|band|21s?|cheat|rope|plate|seated|standing|alternating|single arm|one arm).*curl|curl.*(bicep|barbell|dumbbell|ez bar|cable|machine|kettlebell|band|21s?|suspension)/, 'biceps:curl', 'elbow_flexion', 'biceps'),
  // Back
  R(/shrug/, 'traps:shrug', 'shrug', 'traps_upper'),
  R(/pull ?downs?|pull ?ups?|chin ?ups?/, 'lats:vertical-pull', 'vertical_pull', 'lats'),
  R(/high row/, 'upper_back:high-row', 'row', 'lats', 'traps_mid'),
  R(/\brows?\b/, 'upper_back:row', 'row', 'traps_mid', 'lats'),
  // Chest flys
  R(/(decline|high to low|(?<!to )high).*(fly|flye|flies|crossover)|(fly|flye|crossover).*(decline|high to low)/, 'chest:decline-fly', 'fly', 'chest_lower'),
  R(/(incline|low to high|low).*(fly|flye|flies|crossover)|(fly|flye|crossover).*(incline|low to high)/, 'chest:incline-fly', 'fly', 'chest_upper'),
  R(/\b(fly|flys|flye|flies|flyes|butterfly)\b|pec dec|crossover/, 'chest:fly', 'fly', 'chest_mid'),
  // Presses. Feet up tilts a push up like an incline press, hands up tilts it like a decline.
  R(/pike push ?up|handstand push ?up/, 'front_delts:vertical-press', 'vertical_press', 'delts_front'),
  R(/decline push ?up|feet elevated push ?up/, 'chest:incline-press', 'incline_press', 'chest_upper', 'triceps_lateral'),
  R(/incline push ?up|hands elevated push ?up/, 'chest:decline-press', 'decline_press', 'chest_lower', 'triceps_lateral'),
  R(/incline.*(bench|press)|(bench|chest press).*incline/, 'chest:incline-press', 'incline_press', 'chest_upper', 'triceps_lateral'),
  R(/decline.*(bench|press)|(bench|chest press).*decline/, 'chest:decline-press', 'decline_press', 'chest_lower', 'triceps_lateral'),
  R(/floor press/, 'chest:floor-press', 'horizontal_press', 'chest_mid', 'triceps_lateral'),
  R(/bench press|chest press|push ?ups?|press ?ups?|hex press|squeeze press/, 'chest:flat-press', 'horizontal_press', 'chest_mid', 'triceps_lateral'),
  R(/push press/, 'front_delts:push-press', 'vertical_press', 'delts_front', 'triceps_lateral'),
  R(/landmine press|landmine shoulder press/, 'front_delts:landmine-press', 'vertical_press', 'delts_front', 'triceps_lateral'),
  R(/(overhead|shoulder|military|arnold|strict|viking|z|behind the neck) press/, 'front_delts:vertical-press', 'vertical_press', 'delts_front', 'triceps_lateral'),
];

const UNKNOWN = Object.freeze({ known: false, key: null, pattern: null, regions: Object.freeze([]) });
const cache = new Map();
export function movement(t) {
  if (!t || t.is_custom || typeof t.title !== 'string') return UNKNOWN;
  if (t.primary_muscle_group === 'cardio') return UNKNOWN;
  if (cache.has(t.title)) return cache.get(t.title);
  const s = plain(t.title);
  const r = SKIP.some(x => x.test(s)) ? null : RULES.find(x => x.re.test(s));
  const out = r?.key ? Object.freeze({ known: true, key: r.key, pattern: r.pattern, regions: Object.freeze(r.regions) }) : UNKNOWN;
  if (cache.size > 5000) cache.clear();
  cache.set(t.title, out);
  return out;
}

// "Bench Press (Barbell)" gives "barbell". Smith and machine stay apart.
export const equipment = title => (String(title ?? '').match(/\(([^)]*)\)\s*$/)?.[1] ?? 'none').toLowerCase();
