const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message); });
  await p.goto(`http://localhost:8766/game/index.html?fixed${process.argv[3] || '&low'}`); await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  const step = (n, dt = 1 / 30) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  const out = process.argv[2] || 'h';
  await p.waitForTimeout(800); await step(4); await p.screenshot({ path: out + '_title.png', timeout: 150000 });
  await p.evaluate(() => __dbg.ui.begin(false)); await step(40, 1 / 20); await p.waitForTimeout(500);
  await p.evaluate(() => { for (let i = 0; i < 4; i++) __dbg.spawnEnemy('templar'); }); await step(30, 1 / 20);
  await p.screenshot({ path: out + '_idle.png', timeout: 150000 });
  for (let i = 0; i < 6; i++) await p.evaluate(() => { __dbg.press('atk'); window.__step(4, 1 / 30); });
  await p.screenshot({ path: out + '_atk.png', timeout: 150000 });
  await p.evaluate(() => { __dbg.press('s2'); }); await step(12, 1 / 30); await p.screenshot({ path: out + '_whirl.png', timeout: 150000 });
  await step(40, 1 / 20); await p.evaluate(() => { __dbg.press('s3'); }); await step(16, 1 / 30); await p.screenshot({ path: out + '_leap.png', timeout: 150000 });
  console.log('errors', errs); await b.close();
})();
