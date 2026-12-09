const { chromium } = require('playwright');
// usage: node frame.js page.html out.png t [w h]
(async () => { const [page, out, t, w = 1920, h = 1080] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--max-old-space-size=8192'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('console', m => { if (!/Driver|Clock|deprecated/.test(m.text())) console.log('console:', m.text()); }); p.on('pageerror', e => console.log('err:', e.message));
  const t0 = Date.now(); await p.goto(`http://localhost:8766/scene/${page}?t=${t}`); await p.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  console.log('load+first frame', (Date.now() - t0) / 1000, 's');
  const t1 = Date.now(); await p.evaluate(t => window.renderAt(t), +t); console.log('one more frame', (Date.now() - t1) / 1000, 's');
  await p.screenshot({ path: out }); await b.close(); })();
