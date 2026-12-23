# Blocked

## 1. PubMed's website blocks automated browsers
PubMed pages answered 403 to a scripted browser, and I didn't try to get around it. Instead I read each record through NCBI's own E-utilities API, which serves the same PubMed title and abstract. That covers every study in `evidence.js`.

For the four added studies:
- `raises`: also opened the full paper at Frontiers.
- `recomp`: also opened the full paper on PubMed Central.
- `curls` and `strength`: API record only. The publisher page for `curls` blocks scripts too. I didn't try one for `strength`.

**To clear it:** click those two links in the app and check the titles match.

## 2. Docker image (cleared)
Built and run on Dec 23, 2026. It served every page, passed its health check and finished a login against a fake Hevy. That run also found that `docker stop` took 10 seconds and ended in exit 137. `server.mjs` now handles the stop signal, and a test covers it outside Docker. The image hasn't been rebuilt since that fix.

**To check the fix:** rebuild, run it, then `docker stop` it. It should stop quickly with exit code 0.

## 3. No growth study for back exercises
A search turned up muscle activation work and one registered trial (pulldown vs row) that hadn't started enrolling. So back pairs say "we're going by anatomy".

## Tests in goals.test.mjs
Nothing looked wrong. The file is unchanged.
