// Chest pieces, large (12-12): the hero's chest filling the frame, from the front, the back-left and the back, standing and mid-swing, for each cuirass kind;
// the main camera moved close and the scene drawn once without post effects. usage: node gmant4.js outDir [kinds e.g. 023] [query-extra]
const { open } = require('./lib'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/mant4/', KS = (process.argv[3] || '0123').split('').map(Number), QX = process.argv[4] || '';
const fs = require('fs'); fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + QX, width: 1280, height: 720 });
  await p.evaluate(() => localStorage.clear()); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; });
  const files = [];
  for (const k of KS) { await p.evaluate(k => { const u = __dbg.ui; u.give(20); const it = u.INV.find(i => i && i.base === 'chest'); it.v = k; it.rar = 1; u.EQ.chest = it; u.recalc(); const P = __dbg.player; P.root.rotation.y = 0; P.aimYaw = 0; P.pos.set(0, 0, 0); }, k); await step(10);
    for (const pose of ['idle', 'swing']) { if (pose === 'swing') { await p.evaluate(() => __dbg.strike(0)); await step(7); }
      for (const [ai, a] of [[0, 0], [1, 2.4], [2, Math.PI]]) { await p.evaluate(a => { const P = __dbg.player, c = __dbg.camera, A = P.root.rotation.y + a, d = 1.7; c.position.set(P.pos.x + Math.sin(A) * d, 1.6, P.pos.z + Math.cos(A) * d); const t = P.pos.clone(); t.y = 1.25; c.lookAt(t); c.updateMatrixWorld(); __dbg.renderer.render(__dbg.scene, c); }, a);
        const f = O + `k${k}_${pose}_${ai}.png`; await p.screenshot({ path: f, clip: { x: 390, y: 60, width: 500, height: 560 } }); files.push(f); }
      if (pose === 'swing') await step(20); } }
  console.log(files.length, 'shots; errors', errs.length, errs.slice(0, 3)); await b.close(); })();
