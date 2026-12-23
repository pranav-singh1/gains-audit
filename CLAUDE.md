# Gains Audit for Hevy

Hevy Labs hackathon entry. Reads 4 weeks of Hevy workouts, says what's worth fixing and what to stop stressing about, and saves updated routine copies. Submissions close Jan 16, 2027, 11:59 PM PST. Judges test it with their own accounts.

Read `docs/PLAN.md` before you start. `npm run check` is the finish line.

## Layout
- `public/engine.js` pure logic, no DOM or network. `public/app.js` is the UI. `public/evidence.js` holds the studies. `server.mjs` does Hevy login and API calls.
- No runtime dependencies and no build step. Keep it that way.

## Hard rules
- Never call the real Hevy API or log in. Use `public/demo.js` and the fake Hevy in `test/server.test.mjs`.
- Never read, print or commit `.env`. Never push, publish, deploy, sign up for anything or submit the hackathon form.
- Never edit, skip or delete `test/goals.test.mjs`. If a test there looks wrong, write why in `docs/BLOCKED.md` and move on.
- Never edit someone's original routine. Only create copies.
- Never combine data across users, and never train or tune a model on user data. Hevy's developer terms ban both.
- Escape anything that comes from Hevy before it goes into HTML.

## Science rules
- Every claim needs a key in `evidence.js`. Only add a study after opening its PubMed or DOI page and checking the title, sample and result. If you can't open it, leave the claim out.
- `sure` is Strong, Decent or Weak. One small study is Weak. Anatomy with no growth study behind it is Weak, and the text says so.
- Say what the study found, not more. Untrained people, short trials and tiny samples get mentioned in the note.
- If the log can't show something, say that. Don't guess.

## Copy rules
Short, casual, plain English. No em dashes. No hype. Never call someone's sets wasted, junk or useless. "0 to 2 reps left in the tank" beats "RIR" the first time it shows up.
