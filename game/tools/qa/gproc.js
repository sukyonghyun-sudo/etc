// Real process memory of the test browser while the game loads and plays (Windows): private bytes of the page (renderer) and GPU processes of the
// headless Chrome this script starts, read from the OS. The GPU process holds the textures, buffers and render targets; the renderer holds the JS heap,
// decoded images and geometry copies. usage: node gproc.js [seconds] [query]   (env PAGE for another build, DPR for the device pixel ratio)
const { open } = require('./lib'); const { execSync } = require('child_process');
const S = +(process.argv[2] || 60), Q = process.argv[3] || '?auto&touch', DPR = +(process.env.DPR || 3);
const mem = () => { const out = execSync(`powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"name='chrome.exe'\\" | Where-Object { $_.CommandLine -match 'headless' } | ForEach-Object { ($_.CommandLine -replace '.*--type=([a-z-]+).*','$1') + ' ' + $_.ProcessId + ' ' + $_.PrivatePageCount }"`, { encoding: 'utf8' });
  const r = {}; for (const l of out.trim().split(/\r?\n/)) { const [t, , b] = l.trim().split(' '); const k = /^[a-z-]+$/.test(t) ? t : 'browser'; r[k] = (r[k] || 0) + (+b || 0); }
  for (const k in r) r[k] = Math.round(r[k] / 1048576); return r; };
(async () => { const t0 = Date.now(); const { b, p, errs } = await open({ query: Q, width: 390, height: 844, page: process.env.PAGE || undefined, ctxOpts: { deviceScaleFactor: DPR } });
  console.log('loaded', Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(mem()), 'canvas', await p.evaluate(() => __dbg.renderer.domElement.width + 'x' + __dbg.renderer.domElement.height));
  let peak = {}; for (let s = 0; s < S; s += 10) { await p.waitForTimeout(10000); const m = mem(); for (const k in m) peak[k] = Math.max(peak[k] || 0, m[k]); console.log((s + 10) + 's', JSON.stringify(m)); }
  console.log('peak', JSON.stringify(peak), 'errors', errs.length); await b.close(); })();
