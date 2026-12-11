// W6 weapon swap close up (12-12): the hero standing, greatsword -> mace -> scythe taken up from the inventory; free camera front three-quarter, no HUD,
// frames 0, 2, 4, 6, 9 and 16 after each swap, saved side by side as one strip per swap. usage: node gswapshot.js [out]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/w6/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 420, height: 560 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; const T = __dbg.THREE; window.__gcam = new T.PerspectiveCamera(30, 420 / 560, 0.05, 60);
    window.__shoot = () => { const P = __dbg.player, T = __dbg.THREE; P.root.updateMatrixWorld(true); const m = P.pos.clone().add(new T.Vector3(0, 1.05, 0)), ry = P.root.rotation.y, d = new T.Vector3(0.55, 0.3, 1);
      const w = new T.Vector3(Math.cos(ry) * d.x + Math.sin(ry) * d.z, d.y, -Math.sin(ry) * d.x + Math.cos(ry) * d.z).normalize(); __gcam.position.copy(m).addScaledVector(w, 4.2); __gcam.lookAt(m); __dbg.renderer.setRenderTarget(null); __dbg.renderer.render(__dbg.scene, __gcam); };
    const u = __dbg.ui; u.give(12); u.give(12); u.give(12); const W = u.INV.filter(i => i && i.base === 'weapon'); W[0].v = 0; W[1].v = 6; W[2].v = 9; window.__W = W; u.EQ.weapon = W[0]; u.recalc(); const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; });
  await step(40);
  for (const [n, k] of [['mace', 1], ['scythe', 2]]) { await p.evaluate(k => { const u = __dbg.ui; u.EQ.weapon = __W[k]; u.recalc(); }, k); const F = [0, 2, 4, 6, 9, 16]; let f = 0;
    for (let i = 0; i <= 16; i++) { if (F.includes(i)) { await p.evaluate(() => __shoot()); await p.screenshot({ path: O + `swapc_${n}_${String(f++)}.png` }); } await step(1); } await step(30); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
