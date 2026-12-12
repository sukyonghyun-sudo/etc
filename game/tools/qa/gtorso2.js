// The whole-torso chest kind in play (12-12 18:40): the hero in the game camera wearing plate, then 사슬 갑옷, standing and at three moments of a swing.
// usage: node gtorso2.js outDir
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 960, height: 600, page: process.env.PAGE });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; });
  for (const [n, v] of [['plate', 1], ['mail', 0]]) { await p.evaluate(v => { const u = __dbg.ui; u.give(30); const it = u.INV.find(i => i && i.base === 'chest'); it.v = v; it.rar = 2; u.EQ.chest = it; u.recalc(); const P = __dbg.player; P.root.rotation.y = 2.6; P.aimYaw = 2.6; }, v); await step(12);
    await p.screenshot({ path: O + n + '_0.png', clip: { x: 330, y: 130, width: 300, height: 300 } });
    for (let c = 0; c < 3; c++) { await p.evaluate(c => __dbg.strike(c), c); await step(7); await p.screenshot({ path: O + n + '_' + (c + 1) + '.png', clip: { x: 330, y: 130, width: 300, height: 300 } }); await step(30); } }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
