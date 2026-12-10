// Close-up of the three skills and the death, pressed in play (no enemies): 6 frames each. usage: node gsk2.js outPrefix
const { open } = require('./lib'); const out = process.argv[2];
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq&closeup&nostart' }); const clip = { x: 290, y: 40, width: 700, height: 640 };
  const reset = () => p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.vel.set(0, 0, 0); P.root.rotation.y = Math.PI / 2; P.st = 'idle'; for (const k in P.cds) P.cds[k] = 0; P.mp = 1e4; P.maxMp = 1e4; });
  for (const [s, n, gap] of [['s1', 6, 7], ['s2', 6, 9], ['s3', 6, 7]]) { await reset(); await step(20); await p.evaluate(s => __dbg.press(s), s); for (let i = 0; i < n; i++) { await step(gap, 1 / 60); await shot(`${out}_${s}_${i}.png`, clip); } await step(60); }
  await reset(); await step(20); await p.evaluate(() => { const P = __dbg.player; P.maxHp = 100; P.hp = 1; __dbg.hurt(500, P.pos.clone().add(new __dbg.THREE.Vector3(2, 0, 0))); }); for (let i = 0; i < 6; i++) { await step(14, 1 / 60); await shot(`${out}_dead_${i}.png`, clip); }
  console.log('state', await p.evaluate(() => __dbg.player.st), 'errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
