// 撿漏戰績證明頁（proof.html）偵錯掃描（2026-12-28 建立，保留重跑用）
// 檢查：OG 分享預覽、即時統計/案例由 results.json 渲染、歷史戰績數字與精選案例數、
//       每日長條、試用 CTA、免責聲明、手機/桌機橫向溢出、console 錯誤、首頁戰績入口。
//   node tools/sweep-proof.mjs            # 線上站 proof.html
//   node tools/sweep-proof.mjs --local    # 本機 repo 根目錄（推送前；需 index.html/proof.html/results.json）
//   選項：--widths=390,1280  --shots=目錄  --url=網址
// 需要 playwright-core 與 Chromium：PLAYWRIGHT=/path/to/playwright-core
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const arg = k => { const a = process.argv.find(x => x === '--' + k || x.startsWith('--' + k + '=')); return a ? (a.split('=')[1] ?? true) : null; };
const LOCAL = !!arg('local');
const WIDTHS = String(arg('widths') || '390,1280').split(',').map(Number);
const SHOTS = arg('shots');
const LIVE = String(arg('url') || 'https://playhere888-cat.github.io/2ndstreet-tracker/proof.html');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const base = path.join(os.homedir(), '.cache/ms-playwright');
  try {
    for (const d of fs.readdirSync(base).sort().reverse()) {
      for (const rel of ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/chrome', 'chrome-linux64/chrome']) {
        const p = path.join(base, d, rel);
        if (fs.existsSync(p)) return p;
      }
    }
  } catch {}
  return undefined;
}
let chromium;
try { ({ chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright-core')); }
catch { ({ chromium } = createRequire(import.meta.url)('playwright')); }

let server = null, base = LIVE;
if (LOCAL) {
  const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', svg: 'image/svg+xml', json: 'application/json' };
  server = http.createServer((q, r) => {
    let p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!p.startsWith(root + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end('nf'); }
    r.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(r);
  }).listen(0);
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/proof.html`;
}

const R = { pass: 0, fail: 0, failures: [], metrics: {} };
const ok = (cond, name, detail = '') => {
  if (cond) R.pass++; else { R.fail++; R.failures.push(name + (detail ? ' — ' + detail : '')); }
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  return cond;
};

// results.json 實算（與頁面同邏輯）
const dataBase = LOCAL && !fs.existsSync(path.join(root, 'results.json'))
  ? 'https://playhere888-cat.github.io/2ndstreet-tracker/' : base;
const data = await (await fetch(new URL('results.json', dataBase), { headers: { 'user-agent': 'Mozilla/5.0 sweep-proof' } })).json();
const items = data.items || [];
const bargains = items.filter(i => String(i.bargain_label || '').includes('撿漏'));
const topCount = bargains.filter(i => ['medium', 'high'].includes(i.confidence) && (i.sample_size || 0) >= 8 && i.discount_pct <= 70 && i.price >= 5000).length;
R.metrics = { results_updated: data.updated || '', items: items.length, bargains: bargains.length, live_top_expected: Math.min(12, topCount) };

const browser = await chromium.launch({ executablePath: findChrome() });
for (const width of WIDTHS) {
  const page = await browser.newPage({ viewport: { width, height: width < 600 ? 844 : 900 } });
  const errors = [];
  // 外部圖片/字型載入失敗（沙箱 egress 限制）不算頁面錯誤，JS 錯誤才算
  page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => document.querySelectorAll('#liveGrid .card').length > 0
    || document.getElementById('liveSub').textContent.includes('失敗'), { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(600);
  const m = await page.evaluate(() => ({
    title: document.title,
    ogTitle: document.querySelector('meta[property="og:title"]')?.content || '',
    ogImage: document.querySelector('meta[property="og:image"]')?.content || '',
    ogUrl: document.querySelector('meta[property="og:url"]')?.content || '',
    liveStats: document.querySelectorAll('#liveStats .stat').length,
    liveCards: document.querySelectorAll('#liveGrid .card').length,
    liveSub: document.getElementById('liveSub').textContent,
    goneCards: [...document.querySelectorAll('.card .status')].filter(e => e.textContent.includes('不在架上')).length,
    dailyBars: document.querySelectorAll('#dailyBars .bar-wrap').length,
    trialLinks: [...document.querySelectorAll('a')].filter(a => a.href.includes('t.me/playhere888_trial2_bot')).length,
    honestSpeed: document.body.textContent.includes('約每 10 分鐘掃描') && !/一上架或降價就通知|即時推播|即時通知/.test(document.body.textContent),
    hasDisclaimer: document.body.textContent.includes('消失不等於成交') || document.body.textContent.includes('消失≠售出'),
    hasMethod: document.body.textContent.includes('中位數') && document.body.textContent.includes('樣本至少 5 件'),
    has91: document.body.textContent.includes('91'),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  const tag = `[${width}]`;
  ok(m.title.includes('撿漏戰績'), `${tag} title`, m.title);
  ok(m.ogTitle.includes('撿漏戰績') && m.ogImage.endsWith('og-image.png') && m.ogUrl.endsWith('proof.html'), `${tag} OG 預覽`, m.ogUrl);
  ok(m.liveStats === 4, `${tag} 即時統計 4 格`, String(m.liveStats));
  ok(m.liveCards === R.metrics.live_top_expected, `${tag} 即時案例數與 results.json 實算一致`, `${m.liveCards} vs ${R.metrics.live_top_expected}`);
  ok(m.liveSub.includes('資料更新'), `${tag} 資料更新時間`, m.liveSub);
  ok(m.goneCards === 9, `${tag} 歷史精選案例 9 件`, String(m.goneCards));
  ok(m.dailyBars === 11, `${tag} 每日長條 11 天`, String(m.dailyBars));
  ok(m.trialLinks >= 2, `${tag} 試用 CTA`, String(m.trialLinks));
  ok(m.honestSpeed, `${tag} 推播速度誠實文案（約10分鐘掃描、無即時宣稱）`);
  ok(m.hasDisclaimer && m.hasMethod && m.has91, `${tag} 免責/方法/歷史數字`);
  ok(m.overflow <= 1, `${tag} 無橫向溢出`, `overflow=${m.overflow}`);
  ok(errors.length === 0, `${tag} 無 console/page 錯誤`, errors.slice(0, 3).join(' | '));
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `proof-${width}.png`), fullPage: true }); }
  await page.close();
}

// 首頁戰績入口
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const home = new URL('./', base).href;
  await page.goto(home, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const links = await page.evaluate(() => [...document.querySelectorAll('a')].filter(a => a.getAttribute('href') === 'proof.html').length);
  ok(links >= 1, '首頁有撿漏戰績入口', String(links));
  await page.close();
}

await browser.close();
if (server) server.close();
console.log(JSON.stringify({ pass: R.pass, fail: R.fail, failures: R.failures, metrics: R.metrics }));
process.exit(R.fail ? 1 : 0);
