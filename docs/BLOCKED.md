# Blocked

## 1. PubMed's website blocks automated browsers
PubMed pages answered 403 to a scripted browser, and I didn't try to get around it. Instead I read each record through NCBI's own E-utilities API, which serves the same PubMed title and abstract. That covers every study in `evidence.js`.

For the four added studies:
- `raises`: also opened the full paper at Frontiers.
- `recomp`: also opened the full paper on PubMed Central.
- `curls` and `strength`: API record only. The publisher page for `curls` blocks scripts too. I didn't try one for `strength`.

**To clear it:** click those two links in the app and check the titles match.

## 2. Docker image not built
Docker is installed but its daemon wasn't running, and I didn't start it. The `Dockerfile` is untested.

**To clear it:** start Docker, then `docker build -t gains-audit . && docker run -p 3000:3000 gains-audit` and open `localhost:3000`.

## 3. No growth study for back exercises
A search turned up muscle activation work and one registered trial (pulldown vs row) that hadn't started enrolling. So back pairs say "we're going by anatomy".

## Tests in goals.test.mjs
Nothing looked wrong. The file is unchanged.
