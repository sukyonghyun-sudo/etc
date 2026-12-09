const { chromium } = require('playwright');
(async () => {
  const [, , extra = ''] = process.argv;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message); });
  await p.goto(`http://localhost:8766/game/index.html?fixed${extra}`); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const step = (n, dt = 1 / 30) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  await p.evaluate(() => __dbg.ui.begin(false)); await step(20, 1 / 20);
  console.log('start', JSON.stringify(await p.evaluate(() => __dbg.perf())));
  await p.evaluate(() => { for (let i = 0; i < 20; i++) __dbg.spawnEnemy(['templar', 'ghoul', 'templar', 'apostate', 'knight'][i % 5]); }); await step(30, 1 / 20);
  console.log('20 foes', JSON.stringify(await p.evaluate(() => __dbg.perf())));
  console.log('errors', errs); await b.close();
})();
