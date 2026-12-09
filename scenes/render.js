const { chromium } = require('playwright'); const fs = require('fs');
// usage: node render.js page.html outdir seconds [w h]
(async () => { const [page, out, secs, w = 1920, h = 1080] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--max-old-space-size=8192'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('pageerror', e => console.log('err:', e.message));
  await p.goto(`http://localhost:8766/scene/${page}?t=0`); await p.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const fps = await p.evaluate(() => window.FPS); const n = Math.round(+secs * fps); const t0 = Date.now();
  for (let i = 0; i < n; i++) { const f = `${out}/f_${String(i).padStart(4, '0')}.png`; if (fs.existsSync(f)) continue;
    await p.evaluate(t => window.renderAt(t), i / fps); await p.screenshot({ path: f });
    if (i % 10 === 0) console.log(`frame ${i}/${n} ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  await b.close(); console.log('done'); })();
