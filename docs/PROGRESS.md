# Progress

Every section was checked with `npm run check` and in Chromium with the sample lifter. Sections 2 to 8 landed in fewer, bigger commits than the plan asked for.

| # | What changed | How it was checked | Unsure |
|---|---|---|---|
| 1 | `movements.js` maps titles to movements | Goal tests, title table | Guesses listed in REVIEW.md |
| 2 | Overlap, optional swaps, triceps gap tip | `advice.test.mjs`, page | Back pairs are anatomy only |
| 3 | Swaps in routine copies | `advice.test.mjs`, saved to a fake Hevy | |
| 4 | Effort zones, ease off tip, fix list capped at 5 | `advice.test.mjs`, "good" and "grinding" seen in the page | Ease off needs about 11 sets, my call |
| 5 | Protein math and food guide | `advice.test.mjs`, all three goals read in the page | |
| 6 | New sections, sample lifter, two new figures | Screenshots at 360, 760 and 1240, light and dark. No sideways scrolling | |
| 7 | Host setting, health check, headers, limits, Dockerfile, privacy page | `hosting.test.mjs`, privacy page screenshot | Docker image built and run Dec 23, 2026, see BLOCKED.md |
| 8 | Same gym time toggle and cuts | `sametime.test.mjs`, page, saved to a fake Hevy | Often trades only some sets |
| 9 | Strength trends | `progress.test.mjs`, page | |
| 10 | Title test covers 400+ titles | `movements.test.mjs` | Real library not seen |
| 11 | 360 fake lifters | `lifters.test.mjs`. Found and fixed one crash | |
| 12 | Share card with Download | `share.test.mjs`, downloaded one and looked at it, no requests sent | |
| 13 | Three review passes | REVIEW.md | |
| 14 | Clean stop on SIGTERM and SIGINT, `CLIENT_IP_HEADER`, setup messages that fit a hosted site | `hosting.test.mjs` | Not rerun in Docker. Host header names not tried on a real host |
| 15 | Workout calendar with exercise icons, saved routines, the sets behind each muscle's number, and a clear label for sample or real data | `log.test.mjs` checks it adds up to the chart's numbers, page | |
| 16 | Saving with Hevy's 4 routine limit: picks what fits, steps to do by hand, retries only what's missing | `saving.test.mjs`, `server.test.mjs`, saved to a fake Hevy at 2, 3 and 4 routines | What Hevy really answers at the limit |
| 17 | Calmer look: softer colours, lighter type, cards | Screenshots at 360, 760 and 1240, light and dark. No sideways scrolling | |
| 18 | Added sets go on days that fit: leg work needs a day with leg work, push and pull days come first for their muscles. At most 6 added sets a workout. Says what didn't fit and why. Rebuilt routines match by name | `placement.test.mjs`, page with an upper days only lifter | The 6 set limit is a judgment call. Not checked on Pranav's real routines |
| 19 | Plans from every logged workout, not just saved routines. Hand logged days are sorted by what was trained. Each change says why, split into your log, a study or our call | `placement.test.mjs` with a made-up log shaped like Pranav's calendar, page | Pranav's real log not run yet |
| 20 | Squats count fully for glutes and not for hamstrings (`glutes`). Hip abduction, adduction and lower back work are counted and listed on their own | `placement.test.mjs`, both studies read through PubMed's API | Only two small studies. Leg press stays at half for glutes, since we have no head to head study |
| 21 | Added sets match the fix better. Hip thrusts no longer credit hamstrings, sets that another added lift already covers are taken back, and any help left over is explained | `placement.test.mjs`, rebuilt the 6.6 to 15.6 hamstring case with made-up data | Whole sets still land a little over or under |
| 22 | Save a new routine built from hand logged days. It's off until you tick it, and it follows the 4 routine limit | `newroutine.test.mjs`, `saving.test.mjs`, page saving to a fake Hevy | Not tried on real Hevy |
| 23 | Chart and fixes come first. Workouts fold into a strip that names the latest one | Screenshots at 360, 760 and 1240, light and dark. Printed to PDF to check the icons | |
| 24 | Lists lifts we can't place (custom ones with no muscle, unclear shoulder names, lifts Hevy sends no details for) with a muscle picker. Picks count everywhere and stay in the browser. No gap claims while one is unplaced | `custom.test.mjs`, page with the sample lifter and a fake Hevy account | Real custom exercises not seen. A pick is one main muscle, no helping muscles |
| 25 | A sudden weight change on a machine, cable or Smith bar isn't called weaker or stronger, and strength trends say gyms and machines differ. Barbells and dumbbells still count as before | `progress.test.mjs`, page with a made-up gym switch | No study found on this, so it's marked as our own caution. The 15% cutoff is our call. A slow drift or a smaller jump from new machines can still show as up or down |
| 26 | Clamshells, fire hydrants, lateral band walks and lateral leg raises count as hip abductors, the same as hip abduction, even though Hevy files them under glutes. Lateral leg raises are no longer read as ab work | `movements.test.mjs`, `placement.test.mjs` | Custom versions keep Hevy's tag, since we never judge custom titles |
