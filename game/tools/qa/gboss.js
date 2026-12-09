const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message, e.stack?.split('\n').slice(0, 3).join(' | ')); });
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.type(), m.text().slice(0, 200)); });
  await p.goto(`http://localhost:8766/game/index.html?fixed&low`); await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  const step = (n, dt = 1 / 20) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  await p.evaluate(() => __dbg.ui.begin(false)); await step(20);
  await p.evaluate(() => { __dbg.player.iframe = 999; __dbg.setWave(2); for (const e of __dbg.enemies) e.hp = 0; });
  for (let i = 0; i < 30 && !(await p.evaluate(() => !!__dbg.boss)); i++) await step(10);
  for (let k = 0; k < 8; k++) { const t = Date.now(); await step(5); console.log('step5 ms', Date.now() - t, await p.evaluate(() => [__dbg.enemies.length, __dbg.boss?.st, Math.round(__dbg.boss?.hp)].join(','))); }
  const t = Date.now(); await p.screenshot({ path: 'f_boss.png', timeout: 120000 }); console.log('shot ms', Date.now() - t);
  console.log('errors', errs); await b.close();
})();
