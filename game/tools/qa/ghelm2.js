// Helmet shapes in the game camera and in the character panel's portrait (12-12): for each helmet kind, the hero in play and the panel opened by its button.
// usage: node ghelm2.js [out]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/helm/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 960, height: 600 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; });
  for (const k of [0, 1, 2, 3]) { await p.evaluate(k => { const u = __dbg.ui; u.give(30); const it = u.INV.find(i => i && i.base === 'helm'); it.v = k; it.rar = 2; u.EQ.helm = it; u.recalc(); const P = __dbg.player; P.root.rotation.y = 2.6; P.aimYaw = 2.6; }, k); await step(10);
    await p.screenshot({ path: O + 'g' + k + '.png', clip: { x: 330, y: 150, width: 300, height: 260 } });
    const el = await p.$('[data-p="char"]'); await el.click(); await step(12); await p.screenshot({ path: O + 'c' + k + '.png' }); await el.click(); await step(6); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
