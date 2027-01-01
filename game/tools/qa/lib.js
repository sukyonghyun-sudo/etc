// Shared QA harness: opens the built game in the installed Chrome (GPU) and serves the repo straight from disk through request
// interception, so no local server and no open port are needed. usage: const { open } = require('./lib');
const { chromium, webkit } = require('playwright-core'); const fs = require('fs'), path = require('path');
const ROOT = process.env.AV_ROOT || path.resolve(__dirname, '../../..');
const MIME = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', glb: 'model/gltf-binary', webp: 'image/webp', png: 'image/png', mp3: 'audio/mpeg', mp4: 'video/mp4', jpg: 'image/jpeg', wasm: 'application/wasm', woff2: 'font/woff2', txt: 'text/plain' };
async function open1({ query = '?fixed&hq', width = 1280, height = 720, page = process.env.AV_PAGE || 'game/index.html', ctxOpts = {}, cover = true, film = false } = {}) {
  // ENGINE=webkit: Playwright's WebKit (Safari's engine; set PLAYWRIGHT_BROWSERS_PATH to where it is installed, e.g. _tools/ms-playwright) for Safari-only questions
  const b = process.env.ENGINE === 'webkit' ? await webkit.launch({ headless: true }) : await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--autoplay-policy=no-user-gesture-required', ...(process.env.JSFLAGS ? ['--js-flags=' + process.env.JSFLAGS] : [])] });
  open1.b = b;
  const ctx = await b.newContext({ viewport: { width, height }, ...ctxOpts });
  await ctx.route('http://av.test/**', r => { const u = new URL(r.request().url()); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (process.env.AV_OVER) { const o = u.pathname.replace('/game/assets/', path.resolve(process.env.AV_OVER) + '/'); if (o !== u.pathname && fs.existsSync(o)) f = o; }   // AV_OVER: a folder whose files stand in for game/assets (new models before they go in)
    if (/\.mp4$/.test(f) && fs.existsSync(f)) { const B = fs.readFileSync(f), m = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range || ''), s = m ? +m[1] : 0, e = m && m[2] ? +m[2] : B.length - 1; return r.fulfill({ status: m ? 206 : 200, body: B.subarray(s, e + 1), headers: { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', ...(m ? { 'Content-Range': `bytes ${s}-${e}/${B.length}` } : {}) } }); }   // a film is sought in
    if (fs.existsSync(f) && fs.statSync(f).isFile()) r.fulfill({ body: fs.readFileSync(f), contentType: MIME[f.split('.').pop().toLowerCase()] || 'application/octet-stream' }); else r.fulfill({ status: 404, body: '' }); });
  await ctx.route(u => !u.href.startsWith('http://av.test/') && !u.href.startsWith('data:') && !u.href.startsWith('blob:'), r => r.abort());   // nothing leaves the machine
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => { errs.push(e.message); console.log('ERR:', e.message.slice(0, 300)); }); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) { console.log('CERR:', m.text().slice(0, 200)); if (/WebGLProgram|Shader Error/.test(m.text())) errs.push(m.text().slice(0, 300)); } });   // 12-29: a program that does not compile leaves its things undrawn, and every test still said "errors 0"
  await p.addInitScript(() => localStorage.setItem('av_zoom', '0.85')); if (!film) await p.addInitScript(() => { window.__nofilm = true; });   // K150: a new game opens with the film; the tests go straight into play (film: true to keep it)
  const t0 = Date.now(); await p.goto('http://av.test/' + page + query, { timeout: 180000 }); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); console.log('ready in', ((Date.now() - t0) / 1000).toFixed(1), 's');
  // 12-12: when play starts at once the loading cover holds the game clock until the post-load garbage collection has run (<= 1.5 s); wait for it to lift
  if (cover) await p.waitForFunction(() => { const l = document.getElementById('load'); return !l || l.style.opacity === '0'; }, null, { timeout: 30000 });
  const step = (n, dt = 1 / 30) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  return { b, p, errs, step, shot: async (file, clip) => { await p.screenshot({ path: file, ...(clip ? { clip } : {}) }); console.log('shot', path.basename(file)); } };
}
// 01-02: Chrome now and then loses a page while it loads (any build, the third or so of a run): it is opened anew, twice at most
async function open(o) { for (let k = 0; ; k++) { try { return await open1(o); } catch (e) { if (k > 1 || !/crashed|closed/i.test(e.message)) throw e; console.log('the page was lost while loading, once more'); if (open1.b) await open1.b.close().catch(() => { }); await new Promise(f => setTimeout(f, 3000)); } } }
module.exports = { open, ROOT };
