# Gains Audit for Hevy

Reads your last 4 weeks of Hevy workouts and sorts them into what's worth fixing and what to stop stressing about. Every point links to the study behind it. It can save updated copies of your routines, and it never edits the originals.

Independent companion for Hevy. Not made or endorsed by Hevy.

## Run it

Needs Node 20.12 or newer. Nothing to install.

1. Copy `.env.example` to `.env` and paste in your client ID and secret from https://developers.hevy.com/apps
2. Run `npm start`
3. Open http://localhost:3000 and click Connect Hevy

The redirect URI on your Hevy app has to be exactly `http://localhost:3000/auth/callback`. If you used a different one, set `HEVY_REDIRECT_URI` in `.env`.

Scopes: `read-workout`, `read-exercise`, `modify-routine`.

Run `npm test` for the tests. They use a fake Hevy, so your account isn't touched. `npm run check` also runs the goals in `docs/PLAN.md`, which fail until those features are built.

## Your data

Workouts are fetched when you open the page and never written to disk. Login tokens stay in the server's memory for up to 12 hours. Disconnecting or restarting the server deletes them.

## Files

- `public/engine.js` counting, findings and routine changes
- `public/evidence.js` studies behind each claim
- `public/demo.js` the sample lifter
- `server.mjs` Hevy login and API calls
