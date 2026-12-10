// audit: can a wave soft-lock? spawn positions, enemies reaching a standing player from every side, arena bounds
const { boot } = require('./gu_lib');
(async () => {
  const h = await boot({ query: '?fixed&low' }); const { b, p, errs, step, log, shotO } = h;
  await p.evaluate(() => { __dbg.setWave(5); __dbg.holdWaves(); });
  const spots = [[0, 2], [-11, -3], [0, -7], [19, 0], [15, -10], [0, 17.5], [-17, 9], [10, 12], [-14, -12], [20.5, 3]];
  for (const [x, z] of spots) {
    const r = await p.evaluate(([x, z]) => { const P = __dbg.player; P.pos.set(x, 0, z); P.iframe = 1e9; const out = { bad: 0, n: 0 };
      for (const e of [...__dbg.enemies]) { e.alive = false; e.remove(); } __dbg.enemies.length = 0;
      const kinds = ['templar', 'ghoul', 'knight', 'templar', 'ghoul', 'templar', 'ghoul', 'knight', 'templar', 'ghoul', 'templar', 'ghoul', 'apostate', 'apostate'];
      for (const k of kinds) { const e = __dbg.spawnEnemy(k); e.cd = 1e9; out.n++; if (Math.hypot(e.pos.x, e.pos.z) > 21.01) out.bad++; }
      __step(500, 1 / 20);
      const res = __dbg.enemies.filter(e => e.alive).map(e => ({ k: e.kind, d: +e.pos.distanceTo(P.pos).toFixed(1), at: [+e.pos.x.toFixed(1), +e.pos.z.toFixed(1)], reach: e.T.reach, r: +Math.hypot(e.pos.x, e.pos.z).toFixed(1), st: e.st }));
      out.pp = [+P.pos.x.toFixed(1), +P.pos.z.toFixed(1)]; out.stuck = res.filter(o => o.k !== 'apostate' && o.d > o.reach + 1.6); out.outside = res.filter(o => o.r > 21.05); out.apo = res.filter(o => o.k === 'apostate').map(o => o.d + '@' + o.at); out.maxD = Math.max(...res.filter(o => o.k !== 'apostate').map(o => o.d)); return out; }, [x, z]);
    log('player at', x, z, '->', JSON.stringify(r)); if (r.stuck.length) await shotO('k_stuck_' + x + '_' + z); }
  // player bounds: run outward for 12 s in 4 directions
  for (const k of ['w', 'a', 's', 'd']) { await p.evaluate(() => { for (const e of [...__dbg.enemies]) { e.alive = false; e.remove(); } __dbg.enemies.length = 0; __dbg.player.pos.set(0, 0, 2); }); await p.keyboard.down(k); await p.evaluate(() => __step(260, 1 / 20)); await p.keyboard.up(k); log('run', k, await p.evaluate(() => { const P = __dbg.player.pos; return [+P.x.toFixed(1), +P.z.toFixed(1), +Math.hypot(P.x, P.z).toFixed(2)]; })); }
  // natural wave with a passive player in a corner pocket: does the wave still end if the player only whirls in place?
  console.log('errors', errs.length, errs.slice(0, 5)); await b.close();
})();
