// Pinned against the ossuary altar (12-13, user DM 02:56 photo): the hero at a spot beside the altar / skull pile / brazier with N ghouls crowding in from the
// open side; holding a direction key (W/A/S/D and the diagonals) for 3 s, how far does the hero get? usage: node gpin.js [query] [ghouls=3]
const { open } = require('./lib');
const SPOTS = [[-2.2, -7.6], [2.1, -7.4], [-1.2, -6.4], [0, -6.5], [1.3, -6.4]];
const KEYS = [['s'], ['a'], ['d'], ['w'], ['s', 'a'], ['s', 'd']];
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (process.argv[2] || ''), width: 640, height: 400 }); const NG = +(process.argv[3] || 3);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); const P = __dbg.player; P.maxHp = P.hp = 1e9; }); await step(20);
  let worst = 9, rows = [];
  for (const [x, z] of SPOTS) for (const K of KEYS) {
    await p.evaluate(([x, z, NG]) => { for (const e of __dbg.enemies.splice(0)) e.remove(); const P = __dbg.player; P.pos.set(x, 0, z); P.vel.set(0, 0, 0); P.kb.set(0, 0, 0); P.st = 'idle';
      for (let i = 0; i < NG; i++) { const e = __dbg.spawnEnemy('ghoul'); const a = (i - (NG - 1) / 2) * 0.7; e.pos.set(x + Math.sin(a) * 0.9, 0, z + Math.cos(a) * 0.9); e.hp = e.maxHp = 1e9; } }, [x, z, NG]);
    await step(75);   // they rise and crowd in
    const p0 = await p.evaluate(() => { const P = __dbg.player; return [P.pos.x, P.pos.z]; });
    for (const k of K) await p.keyboard.down(k); await step(90); for (const k of K) await p.keyboard.up(k);
    const p1 = await p.evaluate(() => { const P = __dbg.player; return [P.pos.x, P.pos.z]; }); const d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); worst = Math.min(worst, d); rows.push(`${x},${z} ${K.join('')} ${d.toFixed(2)}`); }
  console.log(rows.filter(r => +r.split(' ')[2] < 1.5).join(' | ') || 'none under 1.5 m'); console.log('least moved in 3 s', worst.toFixed(2), 'm of', rows.length, 'tries; errors', errs.length, errs.slice(0, 2)); await b.close(); })();
