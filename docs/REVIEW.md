# Review log

## Exercise titles I'm unsure about
All from general knowledge. The real library needs a login, so check these against it.

| Title | What I picked | Why I'm unsure |
|---|---|---|
| Triceps Extension (Cable / Dumbbell / Machine) | Unknown | Could be overhead or arms down |
| Leg Curl (Machine) | Unknown | Could be seated or lying |
| Dips | Unknown | Chest or triceps lean |
| Pullover (Dumbbell) | Unknown | Chest or lats |
| Reverse Grip Bench Press, JM Press, Zottman Curl | Unknown | Mixed jobs |
| Decline Push Up | Counts as incline pressing | Feet up tilts it that way, but no growth study here |
| Incline Push Up | Counts as decline pressing | Same reasoning, other way |
| Ring Dips | Chest dip | Depends on lean |
| Hex and Squeeze Press | Flat press twin | Hands together may shift some work to triceps |
| Machine and cable chest press | Flat press twin | Some machines are set on a slight incline |
| Pull up, chin up and every pulldown grip | One movement | Grip may shift some work. No growth study found |
| All rows except high, upright and rear delt | One movement | Elbow path varies a lot |
| Front, goblet, box and belt squat | Back squat twin | Same main job, different lean |
| Hack, pendulum and V squat | One movement | Machines vary |
| Calf Raise, Calf Extension (Machine) | Straight knee | Assumes the knee is straight |
| Bayesian and behind the back curl | Incline curl twin | Both put the arm behind the body |
| Hammer Preacher Curl | Hammer curl | Could be preacher |
| Spider and Concentration Curl | Their own movements | Close to preacher |
| Drag Curl | Regular curl | Elbows move back |
| Glute Ham Raise | Nordic twin | GHR also moves at the hip |
| Copenhagen Plank | Adduction | Also a plank |
| Frog Pumps | Hip thrust twin | Shorter range |
| Donkey Kicks | Glute kickback | Machine setups vary |
| Rear Kick (Machine) | Unknown, so never judged | The title doesn't say enough |
| Lateral, side and side lying leg raises | Hip abduction | Hanging ones stay ab work |
| Close Grip Press (Dumbbell) | Close grip bench | Grip width is up to the lifter |

## Judgment calls
- `reserve`, `partials` and `pressfly` are single studies of 18 to 30 people. CLAUDE.md says one small study is Weak, but PLAN.md names `reserve` and `pressfly` Decent, and `partials` was already Decent. I kept all three. For `reserve`, the single set study (`onesets`) also saw good growth with 2 reps left.
- Ease off needs about 11 or more sets a week for that muscle, on top of the plan's rules. Under that, failure may help a bit.
- Same gym time also protects helper muscles: a bench set isn't cut if triceps would end under 11. It skips focus muscles and leaves at least one set of every lift. So it often trades only some of the sets, and the page says how many.
- One muscle gets one job: add, spread out or trim. 20 sets in one day says "split", not "split" and "trim".
- "Worth fixing" holds a spot for effort and packed sessions, so the five aren't all missing muscles.
- If any work for a muscle is custom or unlisted, we never say something is missing there.
- Strength trends use up to 8 weeks, need 2 weeks and 4 sessions, and restart after a 3 week gap. "Up" needs at least 2.5% and a 90% range that stays above zero. A muscle is up only if more than half its lifts are and none are down.
- Trends skip assisted, weighted bodyweight, band and custom lifts, because the logged weight isn't the full load.

## Pass A: skeptical exercise scientist
Read every claim against its abstract.

| Found | Fixed |
|---|---|
| Triceps tip said "10 week study". The abstract doesn't give a length | Removed |
| Overlap text said no study tested pairs like this. I hadn't checked that | Now says what the review of 8 studies suggests, including that near copies may not add much |
| "No study tested that link directly" for failure and frequency | "We didn't find a study" |
| Gaining faster "mostly added fat, not extra muscle". The study saw a weak hint for biceps | "with little sign of extra muscle" |
| "A small surplus is plenty" from 17 people | "probably plenty" |
| Full range of motion is "a safe default for every lift" from an upper body study | Says the study only covered upper body lifts |
| Strength estimate allows 12 reps, but its study suggests 10 or fewer | Note says so |
| Rep range note left out that heavier loads built more strength | Added |
| `reserve` note said "matched" | Says it was the quads, "about the same" |

Not fixed: the 4, 11 and 19 lines come from a preprint of the volume study. The published abstract doesn't list them. The footer and the note already say so.

## Pass B: first-time user on a phone
Used the page at 360 and 390 px.

| Found | Fixed |
|---|---|
| "Worth fixing" sat under two info sections | Moved right under the chart |
| Easy to think the sample numbers are yours | First line says it's a made-up lifter |
| Ticking a box closed anything you had open | Open parts stay open |
| "The study" links were 32 px tall | 44 px |
| "Plus 6 smaller things" when they were whole missing muscles | "Plus 6 more" |
| "Add 6 sets" didn't say per week | Says "a week" |
| No workouts left blank headings on the page | Those sections hide |
| "Optional swaps" also held tips that aren't swaps | "Optional swaps and tweaks" |

## Pass C: security of server.mjs

| Found | Fixed |
|---|---|
| Anyone could start endless logins | 40 login steps per address every 10 minutes (one login is 2) |
| Sessions and expired logins piled up in memory | Capped at 1000, oldest go first, swept every minute |
| Reloading fast could start many full loads from Hevy | One load at a time per person |
| No content security policy | Strict one, no inline scripts, Google Fonts allowed |
| A login state with unusual characters crashed the compare and blamed Hevy | Compares bytes safely |
| Emoji split across network chunks could be garbled when saving | Body is joined before decoding |
| Bad addresses like `//` and `/%zz` gave a wrong "couldn't reach Hevy" | Clean 400 and 404 |
| Extra fields in a save request went on to Hevy | Only the routine is passed on |
| Logging in again left the old session alive | Old one is dropped |
| Slow or huge requests could hold connections open | Timeouts and smaller header limit |

Known limits:
- Disconnect deletes our tokens but doesn't cancel them at Hevy.
- Styles still allow inline CSS, because the page uses it.
- Without `TRUST_PROXY=1` or `CLIENT_IP_HEADER` behind a proxy, everyone shares one login limit.

## Fake lifters
360 logs from a fixed seed. They found one crash: an empty entry in a saved routine. Fixed. I also broke the code on purpose in 6 places. Two of those weren't caught at first, so I added tests, and now all 6 are.
