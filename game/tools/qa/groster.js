// New enemy roster QA: line-up, enemy attacks with telegraphs/smears, Judgement and leap-slam VFX. Counts page errors.
const { chromium } = require('playwright');
(async () => {
  const [, , out = 'ros', extra = '&low'] = process.argv;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message); }); p.on('console', m => { if (m.type() === 'error') console.log('CERR:', m.text()); });
  await p.addInitScript(() => localStorage.setItem('av_zoom', '0.7'));
  await p.goto(`http://localhost:8766/game/index.html?fixed${extra}`); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const step = (n, dt = 1 / 30) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  const shot = async n => { await p.screenshot({ path: `${out}_${n}.png`, timeout: 250000 }); console.log('shot', n); };
  await p.evaluate(() => { __dbg.ui.begin(false); const P = __dbg.player; P.pos.set(-7, 0, 6); __dbg.setWave(0); P.maxHp = P.hp = 1e7; window._L = ['templar', 'ghoul', 'apostate', 'knight', 'boss'].map(k => __dbg.spawnEnemy(k)); }); await step(110, 1 / 20);
  const place = () => p.evaluate(() => { const P = __dbg.player.pos.clone().add({ x: 0, y: 0, z: 0 }); __dbg.player.pos.set(P.x - 5.5, 0, P.z + 0.6); const off = [[-3.4, 1.2], [-1.2, 1.4], [1.0, 1.2], [3.2, 1.0], [0.6, -2.6]];
    _L.forEach((e, i) => { e.pos.set(P.x + off[i][0], 0, P.z + off[i][1]); e.root.rotation.y = 0.15; e.vel?.set(0, 0, 0); e.cd = 99; }); });
  await place(); await step(2, 1 / 60); await place(); await step(1, 1 / 60);
  console.log(await p.evaluate(() => JSON.stringify(_L.map(e => ({ k: e.kind, n: e.disp, st: e.st, hp: e.maxHp, h: +(new __dbg.THREE.Box3().setFromObject(e.model).max.y - e.pos.y).toFixed(2) })))).catch(e => 'info n/a ' + e.message));
  await shot('lineup');
  await p.evaluate(() => _L.forEach(e => { e.cd = 0; })); await step(14, 1 / 30); await shot('atk');
  await step(10, 1 / 30); await shot('atk2');
  await p.evaluate(() => { _L.forEach(e => { e.cd = 99; }); __dbg.press('s1'); }); await step(5, 1 / 30); await shot('judge');
  await step(12, 1 / 30); await p.evaluate(() => { __dbg.press('s3'); }); await step(16, 1 / 30); await shot('leap');
  console.log(await p.evaluate(() => JSON.stringify(__dbg.perf?.())));
  console.log('errors', errs); await b.close();
})();
