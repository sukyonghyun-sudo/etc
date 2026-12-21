// R43 load peak on the iPhone path (12-21 22:30): in-flight requests, JS heap + ArrayBuffer backing store, sampled every 100 ms until __ready. usage: node game/tools/qa/gloadpeak.js TAG [page] [query]  (env TL=1: timeline)
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname, '../../..'); const [, , TAG, PAGE = 'game/index.html', Q = ''] = process.argv;
const MIME = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', glb: 'model/gltf-binary', webp: 'image/webp', png: 'image/png', wasm: 'application/wasm', ktx2: 'image/ktx2', hdr: 'application/octet-stream' };
const mob = { viewport: { width: 430, height: 743 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1' };
(async () => { const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext(mob);
  // a phone-like network: 25 ms latency + 4 MB/s per file
  await ctx.route('http://av.test/**', async r => { const u = new URL(r.request().url()); const f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (fs.existsSync(f) && fs.statSync(f).isFile()) { const body = fs.readFileSync(f); await new Promise(z => setTimeout(z, 25 + body.length / 4000)); r.fulfill({ body, contentType: MIME[f.split('.').pop().toLowerCase()] || 'application/octet-stream' }); } else r.fulfill({ status: 404, body: '' }); });
  await ctx.route(u => !u.href.startsWith('http://av.test/') && !u.href.startsWith('data:') && !u.href.startsWith('blob:'), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  let fl = 0, flMax = 0, nReq = 0; p.on('request', () => { fl++; nReq++; flMax = Math.max(flMax, fl); }); const dn = () => fl--; p.on('requestfinished', dn); p.on('requestfailed', dn);
  const cdp = await ctx.newCDPSession(p); await cdp.send('Runtime.enable');
  let hMax = 0, bMax = 0, tot = 0; const t0 = Date.now(); let go = true;
  const samp = (async () => { while (go) { try { const h = await cdp.send('Runtime.getHeapUsage'); const used = h.usedSize / 1048576, bs = (h.backingStorageSize || 0) / 1048576; hMax = Math.max(hMax, used); bMax = Math.max(bMax, bs); tot = Math.max(tot, used + bs); if (process.env.TL) { const lb = await p.evaluate(() => (document.getElementById('lb') || {}).style?.width).catch(() => '?'); console.log(((Date.now() - t0) / 1000).toFixed(1), 'fl', fl, 'heap', used.toFixed(0), 'buf', bs.toFixed(0), 'bar', lb); } } catch (e) { } await new Promise(z => setTimeout(z, process.env.TL ? 700 : 100)); } })();
  await p.goto('http://av.test/' + PAGE + Q); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); const tr = (Date.now() - t0) / 1000; go = false; await samp;
  console.log(TAG, JSON.stringify({ readyS: +tr.toFixed(1), reqs: nReq, inflightMax: flMax, heapMaxMB: +hMax.toFixed(0), bufMaxMB: +bMax.toFixed(0), sumMaxMB: +tot.toFixed(0), errors: errs.length }));
  await b.close(); })().catch(e => { console.log(TAG, 'FAILED', String(e).slice(0, 300)); process.exit(1); });
