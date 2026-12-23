// The finish line. Prints ALL GOALS MET only when every test passes and the copy rules hold.
import { spawnSync } from 'node:child_process'; import { readdirSync, readFileSync } from 'node:fs';
let bad = [];
const tests = readdirSync('test').filter(f => f.endsWith('.test.mjs')).map(f => 'test/' + f);
const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...tests], { encoding: 'utf8' });
const n = k => Number(r.stdout.match(new RegExp(`^# ${k} (\\d+)`, 'm'))?.[1] ?? 0);
console.log(`Tests: ${n('pass')} passed, ${n('fail')} failed, ${n('skipped') + n('todo')} skipped`);
for (const m of r.stdout.matchAll(/^\s*not ok \d+ - (.*)$/gm)) console.log('  failing:', m[1]);
if (r.status || n('fail') || n('skipped') || n('todo')) bad.push('tests');
for (const f of readdirSync('public')) if (/\u2014/.test(readFileSync('public/' + f, 'utf8'))) bad.push(`em dash in public/${f}`);
const { EVIDENCE } = await import('../public/evidence.js');
for (const [k, e] of Object.entries(EVIDENCE)) if (!/^https:\/\/(pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/|doi\.org\/)/.test(e.url) || !e.note) bad.push(`evidence "${k}" needs a PubMed or DOI link and a note`);
console.log(bad.length ? 'NOT DONE: ' + bad.join(', ') : 'ALL GOALS MET'); process.exit(bad.length ? 1 : 0);
