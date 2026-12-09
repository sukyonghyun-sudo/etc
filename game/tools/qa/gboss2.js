const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message); });
  await p.goto(`http://localhost:8766/game/index.html?fixed&low`); await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  const step = (n, dt = 1 / 20) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  await p.evaluate(() => __dbg.ui.begin(false)); await step(20);
  await p.evaluate(() => { __dbg.player.iframe = 999; __dbg.setWave(2); for (const e of __dbg.enemies) e.hp = 0; });
  for (let i = 0; i < 30 && !(await p.evaluate(() => !!__dbg.boss)); i++) await step(10);
  await p.evaluate(() => __dbg.ui.gainXP(300));
  for (let i = 0; i < 20; i++) { await step(10); const d = await p.evaluate(() => getComputedStyle(document.getElementById('boss')).display + ' ' + document.body.className); if (!d.includes('cine') && d.startsWith('block')) { console.log('bar visible at', i, d); break; } }
  await p.evaluate(() => { const B = __dbg.boss; __dbg.player.pos.copy(B.pos).add({x:3,y:0,z:2}); B.hp = B.maxHp * 0.45; }); await step(12); await p.waitForTimeout(300);
  await p.screenshot({ path: 'f_bossfight.png' });
  console.log('errors', errs); await b.close();
})();
