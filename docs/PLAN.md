# Build plan

Do these in order. After each one: run `npm test`, commit locally, and add a line to `docs/PROGRESS.md` (what changed, how you checked it, anything unsure).

Already working: weekly set counting, tiers, delt split by name, routine copies, Hevy login, the page. 16 tests cover it. Don't break them.

## 1. Know what each exercise does (`public/movements.js`)

`movement(template)` returns `{ known, key, pattern, regions }`.
- `key` is the same for near twins: same muscle, same angle, same job. Barbell and dumbbell flat bench share one. Flat and incline don't.
- `regions` is what it biases, like `triceps_long`, `triceps_lateral`, `chest_upper`, `gastroc`, `soleus`, `rectus_femoris`.
- Use a table of title rules, not a pile of ifs. Handle Hevy's naming: "Exercise (Equipment)", single arm versions, grips, "Smith Machine", "Assisted".
- Anything unclear, custom names included, is `known: false` and never gets judged.
- Add your own test with at least 150 common Hevy exercise titles and what each should map to. Mark it as written from general knowledge, since the real library needs a login.

How sure we are about each bias:

| Muscle | What the research supports | Sure |
|---|---|---|
| Triceps | Pressing favors the lateral head, extensions favor the long head (`pressing`). Overhead beat arms at the sides (`overhead`) | Weak |
| Hamstrings | Seated curls beat lying (`legcurl`) | Weak |
| Calves | Standing hits the gastroc, seated mostly doesn't. Soleus is about even (`calf`) | Weak |
| Upper chest | Incline won at one of three spots, in untrained men (`incline`) | Weak |
| Chest, press vs fly | About the same growth in trained men (`pressfly`) | Decent |
| Back, biceps, side delts | Look for direct growth studies. If there aren't any, call it anatomy only | Weak |

## 2. Overlap in one session

`audit()` also returns `overlap: [{ id, muscle, exercises, title, why, evidence, sure, kind, swap }]`.

The idea: two near twins in one session aren't bad. The sets still count in full. It only matters if one of those slots could cover something they never train.
- Twins in one session + a gap in that muscle across the whole 4 weeks: offer a swap, `kind: 'swap'`, `swap: { from, to }`. It's optional, never in `fix`.
- Twins in one session + no gap: put it in `relax` with an id starting `overlap`. Tone: "They overlap, and that's fine if you like both."
- Twins on different days: say nothing.
- Require it in at least 2 sessions before mentioning it, so a one-off doesn't count.
- Drop the one with fewer sets. On a tie, drop the later one.
- Only swap to exercises in the user's library, and prefer equipment they already use.

Also add gap tips when a muscle gets enough sets but one region gets almost none. First one: triceps that only get pressing, id `gap-triceps-long`.

## 3. Swaps in routines

`plan()` accepts swap items next to add items. `routineCopy()` puts the new exercise in the same spot with the same number of sets, rest and superset, and clears the weight. Handle a swap and an add that touch the same exercise. The page should show "Swap X for Y" in the routine preview.

## 4. Volume, frequency and effort together

`audit()` also returns `effort: { zone, ... }`, using reps in reserve = 10 minus RPE.
- Under 30% of hard sets rated: `unknown`. Say so and don't guess.
- Mostly 4 or more reps left: `easy`. This is the one that belongs in `fix`.
- Most sets at 10, and the muscle is trained 3+ days a week or gets 19+ sets: `grinding`, with tip `ease-off`.
- Everything else: `good`. Aim people at 0 to 2 reps left. 3 left is not a problem.

What to say, and how strongly:
- Stopping 1 to 2 reps short matched failure in trained lifters over 8 weeks (`reserve`). Decent.
- Failure may stretch recovery (`recovery`), so leaving 1 to 2 makes more sense the more often you train a muscle. That link is reasoning, not something a study tested directly. Say Weak.
- With very few sets, failure may help a bit (`onesets`). Someone doing low volume shouldn't be told to ease off.
- Frequency is only a tool for spreading sets out. Only suggest more days when a session goes past about 11 sets for one muscle.

Never let two items contradict each other. Add tests for that, like "add sets" and "cut sets" for the same muscle, or "push harder" and "ease off" together. Cap `fix` at 5 items, biggest payoff first.

## 5. Food (`public/nutrition.js`)

- `protein(kg)` returns `{ low, high }` at 1.6 and 2.2 g per kg. Move the page's math here.
- `guide(goal)` for `gain`, `maintain`, `lose` returns `{ text, evidence }`.
  - Gain: a small surplus is plenty. Gaining faster mostly added fat (`surplus`). Weak, only 17 people finished.
  - Maintain: you can still build, especially if you're newer. Hit protein. Check a source before you claim this, or leave it out.
  - Lose: keep lifting and keep protein up. Bigger deficits make it harder to build (`deficit`). Decent.
- No calorie targets, deficit numbers, target weights, food logs, streaks or body fat estimates. General info only.
- Body weight stays in the browser. Don't ask Hevy for body measurements.

## 6. The page

- Add the overlap section next to "Optional swaps", using the same item style, checkbox included for swaps.
- Add the effort result and the food goal picker.
- Update the sample lifter so every new feature shows up once: a flat + flat session with no incline, for one. Keep their numbers believable.
- Two or three small movement figures for the new swaps, matching the current ones.
- Check it at 360, 760 and 1240 px wide, light and dark, no sideways scrolling. If you can run a browser, take screenshots and look at them. Install browser tools outside this repo.

## 7. Get it ready to go online (don't deploy)

- `HOST` env var, defaulting to 127.0.0.1. A `/healthz` route. A Dockerfile.
- Set security headers, including a content security policy that still allows Google Fonts.
- Limit login attempts and saved sessions so a stranger can't fill up memory.
- `public/privacy.html`: what we read, why, that workouts aren't stored, how long login tokens last, how to disconnect. Link it in the footer. Leave a clear blank for a contact email.
- `docs/SUBMISSION.md`: draft description, test steps for judges, and a list of the 3 screenshots to take. Don't invent users, results or quotes.
- `docs/MORNING.md`: what got done, what didn't, what needs Pranav, and the 5 things most worth checking by hand.

## 8. Same gym time mode

A toggle that pairs added sets with cuts from muscles at 19+ sets, so each session stays about the same length. Never cut a muscle below 11 sets. Routine copies must handle cuts too.

## 9. Progress check

Estimate strength trends per lift from weight and reps (12 reps or fewer, at least 4 sessions). If a muscle's lifts are clearly going up, say what they're doing is working and rank its fixes lower. If the data is noisy, say it's unclear. Never call it muscle growth.

## 10. Exercise coverage

Grow the title test from 150 to 400+ common exercises, including home gym, bodyweight, Smith and single arm versions. List every guess you're unsure about in `docs/REVIEW.md`.

## 11. Fake lifters

Generate at least 300 varied logs (beginner, bro split, PPL, full body, home gym, only cardio, all custom exercises, long breaks, missing fields, huge logs). Test that nothing crashes or shows NaN, no two items contradict, adds raise sets, cuts lower them, and originals never change. Fix what breaks.

## 12. Share card

A button that draws a clean image of someone's results in the browser with a Download button. No username unless they turn it on. Nothing gets uploaded.

## 13. Three review passes

Fix what you find each time, and log findings and fixes in `docs/REVIEW.md`.
- (a) A skeptical exercise scientist checking every claim against its study.
- (b) A first-time user on a phone.
- (c) A security reviewer on `server.mjs`.

Sections 8 to 12 each need real tests in new files under `test/`. Don't add features beyond this list.

## Out of scope tonight
Form video, leaderboards, accounts, a database, AI chat, building full programs from scratch.
