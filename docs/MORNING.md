# Morning notes

## Done
Plan sections 1 to 13. `npm run check` prints ALL GOALS MET. Work is on the local branch `build-plan`. Nothing was pushed or deployed, and the real Hevy API was never called. (One stray request did hit the hevy.com homepage by mistake. No login or data was sent.)

## Not done
- The Docker image was built and run on Dec 23, 2026, and works against a fake Hevy. It hasn't been rebuilt since the slow `docker stop` was fixed.
- Two of the four new studies were read through PubMed's API only, because the web pages block scripts.

Details in BLOCKED.md.

## Needs you
1. Add a contact email in `public/privacy.html`. There's a dashed box where it goes.
2. Try it with your own Hevy account. Everything so far used a fake Hevy.
3. Pick a host and set the values listed in README.md, including `CLIENT_IP_HEADER` if your host needs it. Update the redirect address on your Hevy app to match.
4. Fill in the link in `docs/SUBMISSION.md`, take the 3 screenshots and submit before Jan 16, 11:59 PM PST.
5. Merge `build-plan` into `main` when you're happy with it.

## 5 things most worth checking by hand
1. **Your own numbers.** Count one muscle's sets for a week and compare.
2. **A saved copy in Hevy.** Look at a swap: same spot, same sets, no weight. Check supersets and rest times too.
3. **Exercise guesses.** Skim the table in REVIEW.md. Start with the ones marked Unknown, since Hevy's library may make them clear.
4. **Strength trends.** Do the "up" lifts match what you remember?
5. **Same gym time.** It's careful, so it may trade fewer sets than you expect. Decide if you like that.
