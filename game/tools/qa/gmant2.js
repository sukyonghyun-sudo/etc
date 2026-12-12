// Chest shapes in the game camera (12-12): for each cuirass kind (0 mail cape, 1 the knight's own plate, 2 bone, 3 templar) the hero in play, turned
// three ways (toward the camera, side, away). usage: node gmant2.js [out]   (env FITS='{"0":[w,lift,fwd,rot,depth],...}' tries other fits)
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/mant/'; fs.mkdirSync(O, { recursive: true });
const FITS = process.env.FITS ? JSON.parse(process.env.FITS) : {};
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 960, height: 600 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; });
  for (const k of [0, 1, 2, 3]) { await p.evaluate(([k, f]) => { const u = __dbg.ui; u.give(30); const it = u.INV.find(i => i && i.base === 'chest') || (u.give(12), u.INV.find(i => i && i.base === 'chest')); it.v = k; it.rar = 2; u.EQ.chest = it; u.recalc(); if (f) __dbg.MANT.place(k, f); }, [k, FITS[k]]);
    for (const [n, ry] of [['t', 2.6], ['s', 1.2], ['a', 0]]) { await p.evaluate(ry => { const P = __dbg.player; P.root.rotation.y = ry; P.aimYaw = ry; }, ry); await step(10);
      await p.screenshot({ path: O + 'g' + k + n + '.png', clip: { x: 330, y: 150, width: 300, height: 260 } }); } }
  console.log('kind now', await p.evaluate(() => __dbg.MANT.kind)); console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
