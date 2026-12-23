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

Run `npm test` for the tests. They use a fake Hevy, so your account isn't touched. `npm run check` runs the same tests, then checks the copy and evidence rules.

## Your data

Workouts are fetched when you open the page and never written to disk. Login tokens stay in the server's memory for up to 12 hours. Disconnecting or restarting the server deletes them.

## Putting it online

There's a `Dockerfile`. Settings, all optional except the Hevy ones:

- `HEVY_CLIENT_ID`, `HEVY_CLIENT_SECRET`
- `HEVY_REDIRECT_URI` your public `https://.../auth/callback`. It has to match your Hevy app exactly.
- `HOST` defaults to `127.0.0.1`. The Dockerfile sets `0.0.0.0`.
- `PORT` defaults to `3000`
- `TRUST_PROXY=1` only if a proxy in front adds the visitor's address to the end of `X-Forwarded-For`. Without this or `CLIENT_IP_HEADER`, everyone behind the proxy shares one login limit.
- `CLIENT_IP_HEADER` names one header your host sets itself with the visitor's address: `cf-connecting-ip` on Render, `x-real-ip` on Railway, `fly-client-ip` on Fly. Use it when the host adds its own address to the end of `X-Forwarded-For`. It wins over `TRUST_PROXY`. If the value isn't a real IP address, the connection's own address is used. Only name a header your host overwrites, or visitors can fake it.
- `MAX_SESSIONS` defaults to `1000`

`/healthz` answers `{"ok":true}`. Run one copy only, since logins live in memory.

The image was built and run on Dec 23, 2026, against a fake Hevy. On `SIGTERM` or `SIGINT` the server stops taking visitors, finishes what's running and exits within 8 seconds. Everyone has to connect again after a restart.

## Files

- `public/engine.js` counting, findings and routine changes
- `public/movements.js` what each exercise does, from its title
- `public/progress.js` strength trends
- `public/nutrition.js` protein and food info
- `public/share.js` the share card
- `public/privacy.html` what we read and keep
- `public/evidence.js` studies behind each claim
- `public/demo.js` the sample lifter
- `server.mjs` Hevy login and API calls
