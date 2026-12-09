// Character line-up under the game lighting, zoomed in (wheel zoom), for art-direction review.
const { chromium } = require('playwright');
(async () => {
  const [, , out = 'chars', extra = '&low'] = process.argv;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message); });
  await p.addInitScript(() => localStorage.setItem('av_zoom', '0.62'));
  await p.goto(`http://localhost:8766/game/index.html?fixed${extra}`); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const step = (n, dt = 1 / 30) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.player.pos.set(-7, 0, 6); }); await step(30, 1 / 20);
  await p.evaluate(() => { window._L = ['zombie', 'orc', 'wraith', 'demon'].map(k => __dbg.spawnEnemy(k)); }); await step(90, 1 / 20);
  const place = () => p.evaluate(() => { const P = __dbg.player.pos; const off = [[-2.3, 0.4], [2.5, 0.3], [-1.3, -2.2], [1.6, -3.6]];
    _L.forEach((e, i) => { e.pos.set(P.x + off[i][0], 0, P.z + off[i][1]); e.root.rotation.y = 0.15; e.vel?.set(0, 0, 0); e.cd = 99; }); });
  await place(); await step(2, 1 / 60); await place(); await step(1, 1 / 60);
  await p.screenshot({ path: out + '.png', timeout: 200000 });
  console.log('errors', errs); await b.close();
})();
