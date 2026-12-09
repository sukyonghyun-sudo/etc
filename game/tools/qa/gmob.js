// Mobile emulation: load as a phone, report texture memory, play a little, screenshot.
const { chromium, devices } = require('playwright');
(async () => {
  const [, , out = 'mob', url = 'game/index.html'] = process.argv;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 });
  const p = await ctx.newPage(); let errs = 0; const t0 = Date.now();
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message); }); p.on('console', m => { if (m.type() === 'error') console.log('CERR:', m.text()); });
  await p.goto(`http://localhost:8766/${url}`); await p.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  console.log('ready s', ((Date.now() - t0) / 1000).toFixed(0));
  await p.screenshot({ path: `${out}_title.png`, timeout: 250000 });
  const r = await p.evaluate(() => { const { scene, THREE } = __dbg; const seen = new Map(); let tex = 0;
    scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k in m) { const t = m[k]; if (t && t.isTexture && !seen.has(t.uuid)) { const im = t.image; const w = im?.width || im?.data?.width || 0, h = im?.height || im?.data?.height || 0; seen.set(t.uuid, [w, h, o.name || o.parent?.name || '', k]); tex += w * h * 4 * 1.33; } } });
    const big = [...seen.values()].filter(v => v[0] >= 2048).length;
    const by = {}; for (const v of seen.values()) { const key = v[0] + 'x' + v[1]; by[key] = (by[key] || 0) + 1; }
    return { n: seen.size, MB: Math.round(tex / 1048576), big, by, perf: __dbg.perf?.(), touch: document.body.classList.contains('touch'), dpr: devicePixelRatio, w: innerWidth, h: innerHeight }; });
  console.log(JSON.stringify(r));
  await p.evaluate(() => { __dbg.ui.begin(false); }); await p.evaluate(() => window.__step && window.__step(60, 1 / 30));
  await p.screenshot({ path: `${out}_play.png`, timeout: 250000 });
  console.log('errors', errs); await b.close();
})();
