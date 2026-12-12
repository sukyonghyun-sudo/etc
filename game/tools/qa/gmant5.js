// Chest pieces, whole figure (12-12, user DM 14:59): each cuirass kind (0 mail, 1 the knight's own plate, 2 bone, 3 templar) standing (front, back) and
// mid-swing (front, back); the main camera 3 m away, drawn once without post effects. usage: node gmant5.js outDir [page] [kinds]
// (page: another build of the game, e.g. the last commit's, for a before / after)
const { open } = require('./lib'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/mant5/', PAGE = process.argv[3] || 'game/index.html', KS = (process.argv[4] || '0123').split('').map(Number);
const fs = require('fs'); fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (process.env.XQ || ''), width: 1280, height: 720, page: PAGE });
  await p.evaluate(() => localStorage.clear()); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; });
  const files = [];
  for (const k of KS) { await p.evaluate(k => { const u = __dbg.ui; u.give(20); const it = u.INV.find(i => i && i.base === 'chest'); it.v = k; it.rar = 1; u.EQ.chest = it; u.recalc(); const P = __dbg.player; P.root.rotation.y = 0; P.aimYaw = 0; P.pos.set(0, 0, 0); }, k); await step(10);
    for (const pose of ['idle', 'swing']) { if (pose === 'swing') { await p.evaluate(() => __dbg.strike(0)); await step(7); }
      for (const [ai, a] of [[0, 0], [2, Math.PI]]) { await p.evaluate(a => { const P = __dbg.player, c = __dbg.camera, A = P.root.rotation.y + a, d = 3; c.position.set(P.pos.x + Math.sin(A) * d, 1.6, P.pos.z + Math.cos(A) * d); const t = P.pos.clone(); t.y = 1; c.lookAt(t); c.updateMatrixWorld(); __dbg.renderer.render(__dbg.scene, c); }, a);
        const f = O + `k${k}_${pose}_${ai}.png`; await p.screenshot({ path: f, clip: { x: 440, y: 40, width: 400, height: 600 } }); files.push(f); }
      if (pose === 'swing') await step(20); } }
  console.log(files.length, 'shots; errors', errs.length, errs.slice(0, 3)); await b.close(); })();
