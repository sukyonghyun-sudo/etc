// Same frame with the old and the new shadow / AO path (12-12): waves held, hero and a ghoul and a flagellant placed by hand, screenshot.
// usage: node gshadcmp.js out.png [query-extra]
const { open } = require('./lib'); const OUT = process.argv[2], QX = process.argv[3] || '';
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + QX });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(30);
  await p.evaluate(() => { const D = __dbg; D.holdWaves(); for (const e of D.enemies) e.remove(); D.enemies.length = 0; const P = D.player; P.pos.set(3, 0, 2); P.vel.set(0, 0, 0); P.root.rotation.y = 0.6;
    for (const [k, x, z] of [['ghoul', 4.5, 0.5], ['flagellant', 1.2, 0.2]]) { D.spawnEnemy(k); const e = D.enemies[D.enemies.length - 1]; e.pos.set(x, 0, z); e.root.position.copy(e.pos); e.think = () => {}; e.act = () => {}; } });
  await step(40); await p.evaluate(() => { for (const e of __dbg.enemies) { e.pos.set(e.pos.x, 0, e.pos.z); } }); await step(2);
  await p.screenshot({ path: OUT }); console.log('errors', errs.length, errs.slice(0, 2)); await b.close(); })();
