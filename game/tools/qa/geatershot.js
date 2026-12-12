// The corpse eater through one attack, from the side, every 0.1 s around the wind-up glint (K9 check: its body must stay on the ground).
// usage: node geatershot.js outDir [query]
const { open } = require('./lib'); const fs = require('fs'), path = require('path'); const [, , O, XQ] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (XQ || ''), width: 900, height: 600 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await step(10);
  await p.evaluate(() => { __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e9; P.pos.set(0, 0, 0); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const e = __dbg.spawnEnemy('eater'); e.pos.set(0, 0, 2.2); window.__E = e; });
  let n = 0, seen = -1; for (let i = 0; i < 600 && n < 8; i++) { await step(1, 1 / 60); const s = await p.evaluate(() => { const e = __E; return { st: e.st, g: !!e.glint, y: e.model.position.y }; });
    if (seen < 0 && s.st === 'atk' && s.g) seen = i; if (seen >= 0 && (i - seen) % 6 === 0) { await p.evaluate(() => { const T = __dbg.THREE, R = __dbg.renderer, e = __E, c = new T.PerspectiveCamera(35, 1.5, 0.1, 60); const h = e.pos.clone().add(new T.Vector3(0, 0.6, 0)); c.position.copy(h).add(new T.Vector3(4.2, 0.6, 0)); c.lookAt(h); R.render(__dbg.scene, c); });
      await p.screenshot({ path: path.join(O, `e${n++}.png`) }); console.log('frame', n, 't+', ((i - seen) / 60).toFixed(2), 'model y', s.y.toFixed(3)); } }
  console.log('errors', errs.length); await b.close(); })();
