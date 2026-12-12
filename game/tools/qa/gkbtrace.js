// Knock-back trace (12-13): one enemy 1.6 m ahead, one strike, then every 0.1 s: position change, |kb|, state and clip, to see what besides the shove moves the body. usage: node gkbtrace.js [kind=eater] [v=0] [c=2] [query]
const { open } = require('./lib'); const [, , K0, V0, C0, XQ] = process.argv; const K = K0 || 'eater', V = +(V0 || 0), C = +(C0 ?? 2);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (XQ || ''), width: 800, height: 600 }); await step(6);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(30);
  await p.evaluate(v => { const U = __dbg.ui, w = { ...U.EQ.weapon, v }; U.EQ.weapon = w; U.recalc(); }, V); await step(20);
  await p.evaluate(K => { const P = __dbg.player; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.kb.set(0, 0, 0); P.root.rotation.y = P.aimYaw = 0; P.st = 'idle'; P.combo = 0;
    const e = __dbg.spawnEnemy(K); e.pos.set(0, 0, 1.6); e.hp = e.maxHp = 1e7; e.st = 'idle'; e.stT = 9; }, K); await step(8);
  const s = await p.evaluate(() => { const e = __dbg.enemies[0]; return [e.pos.x, e.pos.z]; });
  await p.evaluate(c => __dbg.strike(c), C);
  for (let i = 0; i < 16; i++) { await step(3); const q = await p.evaluate(() => { const e = __dbg.enemies[0]; return [e.pos.x, e.pos.z, e.kb.length(), e.st, e.curName, e.react ?? -1]; });
    console.log((i * 0.1 + 0.1).toFixed(1), 'dx', (q[0] - s[0]).toFixed(2), 'dz', (q[1] - s[1]).toFixed(2), 'kb', q[2].toFixed(2), q[3], q[4], 't' + q[5]); }
  console.log('errors', errs.length); await b.close(); })();
