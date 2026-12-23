# Next jobs for Claude Code

Follow CLAUDE.md. Run `npm run check` before and after.

## Already changed
From a review on Dec 23.
- `engine.js`, `movements.js`: rear and side delt lifts with odd names ("Reverse Cable Fly", "Rear Lateral Raise", "Lat Raise", pull aparts) were counted as front delts or side delts. The set counter and the movement table now share one rear delt rule.
- `engine.js`, `app.js`: one break of more than 10 days no longer drags down the weekly numbers. It needs at least 3 workouts in the 4 weeks and only one gap that long. The page says how many days it left out.
- `server.mjs`: loads 9 weeks of workouts, since strength trends use 8. It could stop at about 7.
- `test/counting.test.mjs`: tests for the delt names, the break rule, the break message and the 9 week loading. Nothing tests that the message shows up on the page itself.

## Do now
1. Reuse Hevy's exercise library for a few minutes per session, so a page reload doesn't download it again. Clear it on logout. Hevy allows 1,000 requests per 5 minutes for the whole server.
2. If only some copies save, let the person retry just the ones that failed. Right now they have to delete the saved ones first.

## Wait for Pranav
3. After he tests with his real account: add every exercise the app counted wrong to `movements.test.mjs`, then fix it.
4. After he picks a host: check what that host puts in `X-Forwarded-For` before setting `TRUST_PROXY=1`. If the last address belongs to the host, everyone shares one login limit of about 20 logins per 10 minutes.
