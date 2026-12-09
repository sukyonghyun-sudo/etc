const { chromium } = require('playwright');
(async () => {
  const [, , out = 'look', extra = ''] = process.argv;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message); });
  await p.goto(`http://localhost:8766/game/index.html?fixed${extra}`); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const step = (n, dt = 1 / 30) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  await p.evaluate(() => __dbg.ui.begin(false)); await step(40, 1 / 20);
  await p.evaluate(() => { for (let i = 0; i < 5; i++) __dbg.spawnEnemy(i % 2 ? 'templar' : 'ghoul'); }); await step(40, 1 / 20);
  await p.screenshot({ path: out + '_a.png', timeout: 200000 });
  await p.evaluate(() => { __dbg.player.pos.set(-8, 0, 5); }); await step(40, 1 / 20); await p.screenshot({ path: out + '_b.png', timeout: 200000 });
  await p.evaluate(() => { __dbg.player.pos.set(6, 0, -9); }); await step(40, 1 / 20); await p.screenshot({ path: out + '_c.png', timeout: 200000 });
  console.log('errors', errs); await b.close();
})();
