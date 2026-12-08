// 24개 화면 상태를 실제 Chrome에서 렌더해 점검하고 390px 스크린샷을 남긴다.
// 사용: node scripts/qa.mjs <스크린샷 폴더>   (설치된 Google Chrome 필요, 의존성 없음)
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WIDTHS = [320, 360, 375, 390, 393, 414, 430];
const SHOT = Number(process.env.SHOT ?? 390); // 스크린샷을 남길 폭
const shots = resolve(process.argv[2] ?? 'shots');
const tmp = mkdtempSync(join(tmpdir(), 'moamoa-qa-'));
mkdirSync(shots, { recursive: true });

execFileSync('npx', ['vite', 'build', '--outDir', join(tmp, 'site'), '--logLevel', 'error']);
execFileSync('node', ['scripts/artboards.mjs', join(tmp, 'boards.json')]);
cpSync('public/photos', join(tmp, 'site/photos'), { recursive: true });
const css = readdirSync(join(tmp, 'site/assets')).find((f) => f.endsWith('.css'));
const boards = JSON.parse(readFileSync(join(tmp, 'boards.json'))).flatMap((r) => r.boards);
for (const b of boards) {
  writeFileSync(join(tmp, 'site', `${b.id}.html`),
    `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="assets/${css}"><body><div class="app">${b.html}</div>`);
}

const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${join(tmp, 'profile')}`, '--allow-file-access-from-files', 'about:blank']);
const url = await new Promise((ok, fail) => {
  chrome.on('error', fail);
  chrome.stderr.on('data', (d) => { const m = /ws:\/\/\S+/.exec(d); if (m) ok(m[0]); });
});
const ws = new WebSocket(url);
await new Promise((ok) => ws.addEventListener('open', ok));
let seq = 0;
const wait = new Map();
const events = new Map();
ws.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) wait.get(m.id)(m);
  else events.get(m.method)?.();
});
const send = (method, params, sessionId) => new Promise((ok, fail) => {
  wait.set(++seq, (m) => (m.error ? fail(new Error(m.error.message)) : ok(m.result)));
  ws.send(JSON.stringify({ id: seq, method, params, sessionId }));
});
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const cdp = (m, p) => send(m, p, sessionId);
await cdp('Page.enable');
const evaluate = async (expression) => (await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;

// 페이지 안에서 실행: 가로 넘침, 44px 미만 터치 영역, 글자 대비
const audit = () => {
  const rgb = (s) => s.match(/[\d.]+/g).map(Number);
  const lum = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  const bgOf = (el) => { for (; el; el = el.parentElement) { const c = rgb(getComputedStyle(el).backgroundColor); if (c[3] !== 0) return c; } return [255, 255, 255]; };
  const shown = (el) => el.checkVisibility() && !el.closest('.sr-only');
  const contrast = [];
  for (const el of document.querySelectorAll('.app *')) {
    if (!shown(el) || el.closest(':disabled, label:has(:disabled), figcaption') || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const st = getComputedStyle(el);
    const [x, y] = [lum(rgb(st.color)), lum(bgOf(el))].sort((p, q) => q - p);
    const ratio = (x + 0.05) / (y + 0.05);
    const large = parseFloat(st.fontSize) >= 24 || (parseFloat(st.fontSize) >= 18.66 && +st.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) contrast.push(`${el.textContent.trim().slice(0, 20)} ${ratio.toFixed(2)}`);
  }
  const touch = [];
  for (const el of document.querySelectorAll('button, a[href], summary, label.chip, label.option, select, input.input')) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    const grow = el.matches('.btn.sm, .chip') ? 8 : 0; // ::after 확장
    if (r.height + grow < 44 || r.width < 36) touch.push(`${(el.ariaLabel || el.textContent).trim().slice(0, 20)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  return { overflow: document.documentElement.scrollWidth - innerWidth, contrast, touch };
};

const problems = [];
for (const b of boards) {
  for (const width of WIDTHS) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true });
    const loaded = new Promise((ok) => events.set('Page.loadEventFired', ok));
    await cdp('Page.navigate', { url: pathToFileURL(join(tmp, 'site', `${b.id}.html`)).href });
    await loaded;
    const r = await evaluate(`document.fonts.ready.then(() => (${audit})())`);
    if (r.overflow > 0) problems.push(`${b.id} @${width}: 가로 넘침 ${r.overflow}px`);
    if (width !== SHOT) continue;
    for (const c of r.contrast) problems.push(`${b.id}: 대비 부족 ${c}`);
    for (const t of r.touch) problems.push(`${b.id}: 터치 영역 ${t}`);
    const { cssContentSize } = await cdp('Page.getLayoutMetrics');
    await cdp('Emulation.setDeviceMetricsOverride', { width, height: Math.ceil(cssContentSize.height), deviceScaleFactor: 1, mobile: true });
    const { data } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
    writeFileSync(join(shots, `${b.id}.jpg`), data, 'base64');
  }
}
console.log(`${boards.length}개 상태 × ${WIDTHS.join('/')}px`);
console.log(problems.join('\n') || '문제 없음');
chrome.kill();
await new Promise((ok) => chrome.on('exit', ok));
rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
process.exit(0);
