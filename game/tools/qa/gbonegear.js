// Bone armour refit (12-13, user DM 12-12 23:02 "bone armour may be worn if it sits well on the body"): the hero in the knight's own plate (chest 1, gloves 0)
// and in the bone set (납골당 갑옷 chest 2 + 뼈 주먹 gloves 2), seen by the game camera turned three ways, standing and mid-swing, and a close side view.
// usage: node gbonegear.js outDir [query]   writes <set>_<view>.png
const { open } = require('./lib'); const fs = require('fs'); const [, , O, XQ] = process.argv; fs.mkdirSync(O, { recursive: true });
const wear = (p, c, g) => p.evaluate(([c, g]) => { const u = __dbg.ui; for (const [base, v] of [['chest', c], ['gloves', g]]) { let it = u.INV.find(i => i && i.base === base); for (let n = 0; !it && n < 30; n++) { u.give(12 + n * 3); it = u.INV.find(i => i && i.base === base); } if (!it) return 'no ' + base; it.v = v; it.rar = 2; u.EQ[base] = it; } u.recalc(); return 'ok'; }, [c, g]);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (XQ || ''), width: 960, height: 600 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.maxHp = P.hp = 1e7; });
  for (const [set, c, g] of [['plate', 1, 0], ['bone', 2, 2]]) { console.log(set, await wear(p, c, g));
    for (const [n, ry] of [['t', 2.6], ['s', 1.2], ['a', 0]]) { await p.evaluate(ry => { const P = __dbg.player; P.root.rotation.y = ry; P.aimYaw = ry; }, ry); await step(12); await p.screenshot({ path: `${O}/${set}_g${n}.png`, clip: { x: 330, y: 130, width: 300, height: 300 } });
      if (n === 's') { await p.evaluate(() => __dbg.strike(0)); await step(7); await p.screenshot({ path: `${O}/${set}_gsw.png`, clip: { x: 330, y: 130, width: 300, height: 300 } }); await step(25); } }
    for (const [n, a] of [['f', 0.3], ['side', 1.57], ['back', Math.PI]]) { await p.evaluate(a => { const P = __dbg.player, c = __dbg.camera, A = P.root.rotation.y + a, d = 2.4; c.position.set(P.pos.x + Math.sin(A) * d, 1.7, P.pos.z + Math.cos(A) * d); const t = P.pos.clone(); t.y = 1.3; c.lookAt(t); c.updateMatrixWorld(); __dbg.composer.render(); }, a);
      await p.screenshot({ path: `${O}/${set}_c${n}.png`, clip: { x: 330, y: 0, width: 300, height: 420 } }); } }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
