/* Records the one-minute tour as a video, for LinkedIn and the like. An optional tool: the site does not need it.

     npm install --no-save playwright-core        in any folder; node looks for it next to this file and above, or in NODE_PATH's place:
     PLAYWRIGHT=/path/to/node_modules/playwright-core/index.mjs node scripts/record-tour.mjs [options]

     --url http://localhost:4321/     where the site is served (python3 -m http.server 4321)
     --out folder                     default: the system's folder for temporary files; videos do not belong in this repository
     --size 1920x1080,1080x1350       one video for each; an upright size is laid out as on a phone
     --theme dark|light   --season spring|summer|autumn|winter

   Chrome records its own tab (H.264 in .mp4, or .webm where it cannot), so ffmpeg is not needed. The page opens as ?tour=record, which
   hides the keys and the cursor. By hand: open /?tour=record#tour and record the window with any screen recorder. */
import { createWriteStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values: opt } = parseArgs({ options: { url: { type: 'string', default: 'http://localhost:4321/' }, out: { type: 'string', default: path.join(tmpdir(), 'tour-video') }, size: { type: 'string', default: '1920x1080,1080x1350' }, theme: { type: 'string', default: 'dark' }, season: { type: 'string', default: '' } } });
const SIZES = opt.size.split(',').map((s) => { const m = /^(\d{3,4})x(\d{3,4})$/.exec(s.trim()); if (!m) throw new Error(`Not a size: ${s}`); return [+m[1], +m[2]]; });
const WIDE = 1280, UPRIGHT = 540;               // CSS pixels across the picture; more real pixels make it sharp
const LAST = 4000, LIMIT = 100000;              // ms: how long the last card stays, when to give up
const FADE = 600;                               // ms: the first page has gone by then
const BITS = 14e6, FPS = 60;
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core').catch(() => { console.error('playwright-core is missing. See the top of this file.'); process.exit(1); });

/* runs in the page: Chrome gives the tab itself, without a question, because of the flag below */
async function capture({ w, h, fps, bits }) {
  const stream = await navigator.mediaDevices.getDisplayMedia({ preferCurrentTab: true, audio: false, video: { width: w, height: h, frameRate: { ideal: fps }, cursor: 'never' } });
  const type = ['video/mp4;codecs=avc1.640033', 'video/mp4', 'video/webm;codecs=vp9'].find((q) => MediaRecorder.isTypeSupported(q)), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bits });
  let sent = Promise.resolve();
  rec.ondataavailable = (e) => { sent = sent.then(async () => { const b = new Uint8Array(await e.data.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); await window.__save(btoa(s)); }); };
  window.__stop = () => new Promise((done) => { rec.onstop = () => sent.then(done); rec.stop(); stream.getTracks().forEach((q) => q.stop()); });
  window.__rec = rec; return { type, ...stream.getVideoTracks()[0].getSettings() };
}

async function record([w, h]) {
  const across = w > h ? WIDE : UPRIGHT, scale = w / across, down = Math.round(h / scale);
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [`--force-device-scale-factor=${scale}`, `--window-size=${across},${down}`, '--auto-accept-this-tab-capture', '--hide-scrollbars', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
  try {
    const page = await (await browser.newContext({ viewport: null })).newPage(), cdp = await page.context().newCDPSession(page), { windowId } = await cdp.send('Browser.getWindowForTarget');
    const inner = () => page.evaluate(() => [innerWidth, innerHeight, outerWidth, outerHeight]), [iw, ih, ow, oh] = await inner();
    await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: across + ow - iw, height: down + oh - ih } });
    await page.addInitScript(({ theme, season }) => { localStorage.setItem('theme', theme); if (season) localStorage.setItem('season', season); }, opt);
    await page.addInitScript(`window.__capture = ${capture}`); const url = new URL(opt.url); url.searchParams.set('tour', 'record'); await page.goto(url.href); await page.waitForSelector('html.live', { timeout: 30000 }); await page.waitForTimeout(1500);
    const size = await inner(); if (size[0] !== across || size[1] !== down) throw new Error(`The window is ${size[0]}x${size[1]}, not ${across}x${down}`);

    let file = null, out = null; await page.exposeFunction('__save', (data) => new Promise((done, fail) => out.write(Buffer.from(data, 'base64'), (e) => (e ? fail(e) : done()))));
    await page.evaluate((o) => { window.__ready = new Promise((done) => addEventListener('keydown', () => done(window.__capture(o)), { once: true })); window.__ready.catch(() => {}); }, { w, h, fps: FPS, bits: BITS });
    await page.keyboard.press('F9'); const got = await page.evaluate(() => window.__ready);      // Chrome shares a tab only after a press
    file = path.join(opt.out, `tour-${w}x${h}.${got.type.includes('mp4') ? 'mp4' : 'webm'}`); out = createWriteStream(file); console.log(file, got.type, `${got.width}x${got.height}`, `${got.frameRate} fps`);
    await page.evaluate(() => { document.querySelector('[data-tour]').click(); }); await page.waitForSelector('html.touring'); await page.waitForTimeout(FADE); await page.evaluate(() => window.__rec.start(1000)); const began = Date.now();
    await page.waitForSelector('html.tour-end', { timeout: LIMIT }); await page.waitForTimeout(LAST); await page.evaluate(() => window.__stop()); await new Promise((done) => out.end(done)); console.log(`${((Date.now() - began) / 1000).toFixed(1)} s`);
  } finally { await browser.close(); }
}

await mkdir(opt.out, { recursive: true });
for (const size of SIZES) await record(size);
