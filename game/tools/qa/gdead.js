const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto(`http://localhost:8766/game/index.html?fixed&low`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  await p.evaluate(() => __dbg.ui.begin(false)); await p.evaluate(() => window.__step(20, 1 / 20));
  await p.evaluate(() => { __dbg.player.iframe = 0; __dbg.player.hp = 5; const e = __dbg.spawnEnemy('knight'); e.pos.copy(__dbg.player.pos).add({x:1,y:0,z:0}); e.st='chase'; });
  for (let i = 0; i < 40; i++) { await p.evaluate(() => window.__step(2, 1/20)); const hp = await p.evaluate(() => __dbg.player.hp); if (hp <= 0) { console.log('died at', i); break; } }
  for (let t = 0; t < 8; t++) { await p.waitForTimeout(700); const s = await p.evaluate(() => { const P = document.getElementById('p-dead'), cs = getComputedStyle(P); return [document.body.className, P.className, cs.opacity, cs.visibility, cs.zIndex, getComputedStyle(document.getElementById('dim')).opacity, getComputedStyle(P.querySelector('h1')).opacity].join(' | '); }); console.log(t, s); }
  await p.screenshot({ path: 'dbg_dead.png' });
  await b.close();
})();
