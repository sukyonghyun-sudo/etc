// Current-state capture: gameplay view and a close-up of the player. usage: node now.js outPrefix
const { open } = require('./lib'); const out = process.argv[2] || 'now';
(async () => { for (const [tag, q] of [['play', '?fixed&hq'], ['close', '?fixed&hq&closeup']]) { const { b, p, errs, step, shot } = await open({ query: q });
    await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.root.rotation.y = Math.PI * 0.85; }); await step(40, 1 / 30);
    if (tag === 'play') { await p.evaluate(() => { const P = __dbg.player.pos; ['templar', 'ghoul', 'knight'].forEach((n, i) => { const e = __dbg.spawnEnemy(n); const a = -0.6 + i * 0.6; e.pos.set(P.x + Math.sin(a) * 3.2, 0, P.z - Math.cos(a) * 3.2); }); }); await step(60, 1 / 30); }
    await shot(`${out}_${tag}.png`); console.log('errors', errs.length); await b.close(); } })();
