// Helmet shapes (12-12): the hero wearing each helmet kind (0 the knight's own, 1 bascinet, 2 horned, 3 crown), close-up from the front-side and the side,
// then in the game camera. usage: node ghelm.js [out]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/helm/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq&closeup', width: 960, height: 640 });
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); });
  console.log('helm info', await p.evaluate(() => JSON.stringify({ box: __dbg.HELM.box, kinds: Object.keys(__dbg.HELM.m), base: !!__dbg.HELM.base })));
  for (const k of [0, 1, 2, 3]) { await p.evaluate(k => { const u = __dbg.ui; u.give(12); const it = u.INV.find(i => i && i.base === 'helm') || (u.give(30), u.INV.find(i => i && i.base === 'helm')); if (it) { it.v = k; u.EQ.helm = it; } u.recalc(); return !!it; }, k);
    for (const [n, ry] of [['a', Math.PI / 2 - 0.5], ['b', Math.PI / 2 + 0.6], ['c', 0]]) { await p.evaluate(ry => { const P = __dbg.player; P.root.rotation.y = ry; P.aimYaw = ry; }, ry); await step(k === 0 && n === 'a' ? 40 : 8); await shot(O + 'k' + k + n + '.png', { x: 330, y: 20, width: 420, height: 380 }); } }
  console.log('kind now', await p.evaluate(() => __dbg.HELM.kind));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
