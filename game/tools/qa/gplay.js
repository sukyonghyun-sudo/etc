// The hero's run and first strike as the player sees them, from the game camera. usage: node gplay.js outPrefix [query]
const { open } = require('./lib'); const out = process.argv[2], Q = process.argv[3] || '?fixed&hq&nostart';
(async () => { const { b, p, errs, step, shot } = await open({ query: Q }); const clip = { x: 440, y: 150, width: 400, height: 360 };
  await p.evaluate(() => { __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(-6, 0, 5); P.vel.set(0, 0, 0); }); await step(30);
  for (const [k, n] of [['d', 10], ['s', 6], ['a', 6], ['w', 6]]) { await p.keyboard.down(k); await step(26); for (let i = 0; i < n; i++) { await step(2); await shot(out + '_p' + k + i + '.png', clip); } await p.keyboard.up(k); await step(20); await p.evaluate(() => { __dbg.player.pos.set(-6, 0, 5); }); await step(4); }
  await p.evaluate(() => { const P = __dbg.player; P.pos.set(2, 0, 4); P.root.rotation.y = Math.PI / 2; const e = __dbg.spawnEnemy('templar'); e.pos.set(4.1, 0, 4.1); e.maxHp = e.hp = 1e7; }); await step(50);
  for (let k = 0; k < 3; k++) { await p.evaluate(() => __dbg.press('atk')); for (let i = 0; i < 12; i++) { await step(1, 1 / 60); await step(1, 1 / 60); if (i % 2 === 1 || k === 0) await shot(out + '_pk' + k + '_' + String(i).padStart(2, '0') + '.png', clip); if (i === 7) await p.evaluate(() => __dbg.press('atk')); } }
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
