const { chromium } = require('playwright');
const [,, out = 'u2', W = 1280, H = 720, extra = '', mode = 'desk'] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +W, height: +H }, hasTouch: mode === 'touch' });
  p.on('pageerror', e => console.log('ERR:', e.message, e.stack?.split('\n').slice(0, 3).join(' | ')));
  await p.goto(`http://localhost:8766/game/index.html?fixed&low${extra}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  const step = (n, dt = 1 / 30) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  const shot = async n => { await step(1); await p.screenshot({ path: `${out}_${n}.png` }); console.log('shot', n); };
  await p.waitForTimeout(1200); await step(3); await shot('title');
  await p.evaluate(() => __dbg.ui.begin(false)); await step(30, 1 / 20); await p.waitForTimeout(900);
  await p.evaluate(() => { const D = __dbg; for (let i = 0; i < 5; i++) D.spawnEnemy(i % 2 ? 'templar' : 'apostate'); __dbg.ui.gainXP(60); });
  for (let i = 0; i < 25; i++) await p.evaluate(() => { __dbg.press('atk'); window.__step(3, 1 / 20); });
  await p.evaluate(() => { __dbg.ui.drop(3); window.__step(6, 1 / 20); }); await shot('hud');
  await p.evaluate(() => { __dbg.ui.give(10); __dbg.ui.give(2, 3); __dbg.ui.open('inv'); }); await step(10); await p.waitForTimeout(300); await shot('inv');
  if (mode !== 'touch') { await p.evaluate(() => __dbg.ui.close('inv')); await p.keyboard.press('m'); await step(8); await p.waitForTimeout(400); await shot('map'); await p.keyboard.press('Escape'); }
  else { await p.evaluate(() => __dbg.ui.close('inv')); }
  await p.evaluate(() => { __dbg.player.pos.set(-10.8, 0, -3); __dbg.ui.talk(); }); await step(10); await p.waitForTimeout(1500); await shot('dlg');
  await p.evaluate(() => { __dbg.ui.close('dlg'); __dbg.player.iframe = 0; __dbg.player.hp = 5; }); await p.evaluate(() => { const e = __dbg.spawnEnemy('knight'); e.pos.copy(__dbg.player.pos).add({x:1,y:0,z:0}); e.st='chase'; window.__step(80, 1/20); });
  await p.waitForTimeout(3600); await step(4); await shot("dead");
  await b.close();
})();
