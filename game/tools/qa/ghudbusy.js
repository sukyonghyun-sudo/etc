// What is on screen in a real fight (12-13 user DM 01:53 "too much information on screen"): a mid wave, the hero swinging at the nearest enemy, shots every 6 s.
// usage: node ghudbusy.js outDir [wave=4] [query] [w=1280] [h=720]
const { open } = require('./lib'); const [, , OUT, W0, XQ, WW, HH] = process.argv; const fs = require('fs'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (XQ || ''), width: +(WW || 1280), height: +(HH || 720) }); await step(6);
  await p.evaluate(w => { __dbg.ui.begin(false); __dbg.setWave(w); const P = __dbg.player; P.maxHp = P.hp = 1e6; }, +(W0 || 4)); let n = 0;
  for (let f = 0; f < 30 * 40; f++) { if (f % 6 === 0) await p.evaluate(() => { const P = __dbg.player, es = __dbg.enemies.filter(e => e.alive); if (P.hp < 5e5) P.maxHp = P.hp = 1e6; if (!es.length) return; es.sort((a, c) => a.pos.distanceTo(P.pos) - c.pos.distanceTo(P.pos)); const e = es[0], d = e.pos.distanceTo(P.pos); P.aimYaw = P.root.rotation.y = Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if (d < 2.6) __dbg.press('atk'); else { P.pos.lerp(e.pos, 0.04); } });
    await step(1); if (f > 0 && f % 180 === 0) await p.screenshot({ path: `${OUT}/busy_${n++}.png` }); }
  console.log('shots', n, 'errors', errs.length, errs.slice(0, 2)); await b.close(); })();
