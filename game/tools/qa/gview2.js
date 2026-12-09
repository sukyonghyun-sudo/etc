// Environment views: teleport the player and shoot. usage: node gview.js out "x,z;x,z;..." zoom extra
const { chromium } = require('playwright');
(async () => {
  const [, , out = 'view', pts = '0,0', zoom = '1.3', extra = '&low'] = process.argv;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message); }); p.on('console', m => { if (m.type() === 'error') console.log('CERR:', m.text()); });
  await p.addInitScript(z => localStorage.setItem('av_zoom', z), zoom);
  await p.goto(`http://localhost:8766/game/index.html?fixed${extra}`); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const step = (n, dt = 1 / 30) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); const P = __dbg.player; P.maxHp = P.hp = 1e7; });
  if (process.env.LOOT) await p.evaluate(() => { const P = __dbg.player; P.pos.set(4, 0, 3); __dbg.ui.drop(1, 1); __dbg.ui.drop(1, 2); __dbg.ui.drop(1, 3); });
  let i = 0; for (const s of pts.split(';')) { const [x, z] = s.split(',').map(Number);
    await p.evaluate(([x, z]) => { __dbg.player.pos.set(x, 0, z); for (const e of __dbg.enemies) e.pos.set(60, 0, 60); }, [x, z]); await step(40, 1 / 20);
    await p.screenshot({ path: `${out}_${i++}.png`, timeout: 250000 }); console.log('shot', i - 1); }
  console.log(JSON.stringify(await p.evaluate(() => __dbg.perf?.()))); console.log('errors', errs); await b.close();
})();
