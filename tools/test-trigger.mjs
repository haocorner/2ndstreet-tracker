// 觸發器測試（2026-12-28）：打開網址不會觸發掃描；定時器在時段內才觸發。
// 不連外：fetch 換成假的，不會真的叫 GitHub 掃描。  node tools/test-trigger.mjs
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../speed-trigger/worker.js', import.meta.url), 'utf8');
const worker = (await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))).default;

let calls = [], lastRun = null, fail = 0;
globalThis.fetch = async (url, init = {}) => {
  calls.push(`${init.method || 'GET'} ${url}`);
  return init.method === 'POST' ? new Response(null, { status: 204 })
    : Response.json({ workflow_runs: lastRun ? [lastRun] : [] });
};
const RealDate = Date;
const at = iso => { globalThis.Date = class extends RealDate {
  constructor(...a) { super(...(a.length ? a : [iso])); }
  static now() { return new RealDate(iso).getTime(); }
}; };
const log = console.log;
const ok = (c, n) => { if (!c) fail++; log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const tick = async (iso, run = null) => {
  at(iso); calls = []; lastRun = run;
  console.log = () => {};
  const jobs = [];
  await worker.scheduled({}, { GH_TOKEN: 'x' }, { waitUntil: p => jobs.push(p) });
  await Promise.all(jobs);
  console.log = log;
  return calls.some(c => c.startsWith('POST') && c.endsWith('/dispatches'));
};

at('2026-12-28T04:00:00Z');
for (const [path, method] of [['/', 'GET'], ['/', 'POST'], ['/run?x=1', 'GET']]) {
  calls = [];
  const r = await worker.fetch(new Request('https://t.example' + path, { method }), { GH_TOKEN: 'x' }, {});
  ok(r.status === 404 && calls.length === 0, `打開網址（${method} ${path}）回 404、不觸發掃描`);
}
ok(await tick('2026-12-28T04:00:00Z'), '台灣 12:00 定時器會觸發');
ok(!(await tick('2026-12-28T01:30:00Z')), '台灣 09:30 不觸發');
ok(!(await tick('2026-12-28T13:00:00Z')), '台灣 21:00 不觸發');
ok(!(await tick('2026-12-28T04:00:00Z', { id: 1, status: 'in_progress', created_at: '2026-12-28T03:50:00Z' })), '上一輪還在跑時不觸發');
process.exit(fail ? 1 : 0);
