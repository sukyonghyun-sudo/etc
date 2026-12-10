// Enemy reactions to the greatsword combo: a ghoul, a templar and a knight in front of the hero; per hit window, how far each is shoved (sideways x = hero's
// left, back z), whether he is staggered and for how long, and how far his body tilts. Also frames from above every 0.1 s. usage: node greact.js outDir [mode=combo|whirl]
const { open } = require('./lib'); const fs = require('fs'), path = require('path'); const out = process.argv[2], MODE = process.argv[3] || 'combo'; fs.mkdirSync(out, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq&nostart', width: 900, height: 700 });
  await p.evaluate(MODE => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.st = 'idle'; P.mp = P.maxMp = 1e4; for (const k in P.cds) P.cds[k] = 0;
    const L = MODE === 'whirl' ? [['ghoul', 0.4, 1.9], ['templar', 2.4, 2.0], ['knight', -1.9, 2.2]] : [['ghoul', 0.35, 2.3], ['templar', 0, 2.5], ['knight', -0.35, 2.4]];
    L.forEach(([k, a, r]) => { const e = __dbg.spawnEnemy(k); e.pos.set(Math.sin(a) * r, 0, Math.cos(a) * r); e.maxHp = e.hp = 1e6; e.cd = 99; e.root.rotation.y = Math.atan2(-e.pos.x, -e.pos.z); }); }, MODE);
  await step(75); const log = [];
  await p.evaluate(() => { window.__p0 = __dbg.enemies.map(e => e.pos.clone()); });
  for (let i = 0; i < +(process.env.NF || 66); i++) { await p.evaluate(m => { __dbg.press(m === 'whirl' ? 's2' : 'atk'); for (const e of __dbg.enemies) { e.cd = 99; } }, i === 0 || MODE === 'combo' ? MODE : 'none'); await step(1, 1 / 30);
    log.push(await p.evaluate(() => __dbg.enemies.map(e => ({ x: +e.pos.x.toFixed(2), z: +e.pos.z.toFixed(2), st: e.st, re: e.react ?? -1, tilt: +Math.hypot(e.lift.rotation.x, e.lift.rotation.z).toFixed(2), hp: e.hp }))));
    if (i % 3 === 0) { await p.evaluate(() => { const T = __dbg.THREE, R = __dbg.renderer, c = new T.PerspectiveCamera(40, 900 / 700, 0.1, 80); c.position.set(1.5, 6.5, -3.2); c.lookAt(0, 0.6, 1.6); R.render(__dbg.scene, c); }); await p.screenshot({ path: path.join(out, `f${String(i / 3).padStart(3, '0')}.png`) }); } }
  const names = MODE === 'whirl' ? ['ghoul', 'templar', 'knight'] : ['ghoul', 'templar', 'knight'];
  for (let k = 0; k < 3; k++) { let hits = [], last = log[0][k]; log.forEach((f, i) => { const e = f[k]; if (e.hp < last.hp) hits.push(i); last = e; });
    const w = hits.map((h, j) => { const a = log[Math.max(0, h - 1)][k], z = log[Math.min(log.length - 1, (hits[j + 1] || h + 18) - 1)][k]; const seg = log.slice(h, (hits[j + 1] || h + 18)); const hitT = seg.filter(f => f[k].st === 'hit').length / 30;
      return `t${((h + 1) / 30).toFixed(2)} tier ${log[h][k].re} shove x ${(z.x - a.x).toFixed(2)} z ${(z.z - a.z).toFixed(2)} stagger ${hitT.toFixed(2)}s tilt max ${Math.max(...seg.map(f => f[k].tilt)).toFixed(2)}`; });
    console.log(names[k] + ':\n  ' + w.join('\n  ')); }
  console.log('errors', errs.length); await b.close(); })();
