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
