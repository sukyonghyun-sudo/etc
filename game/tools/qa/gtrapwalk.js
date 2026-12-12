// Walk-out test (12-13, user DM 02:56 "stuck here"): the hero's middle put in every narrow gap between two solids (gtrap.js), then walked 4 m/s for 2 s in
// each of 16 directions through the game's own collide(); a start is a trap when no direction gets it 1.5 m away. Also how deep inside any solid it ends.
// usage: node gtrapwalk.js [query]
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (process.argv[2] || ''), width: 400, height: 300 }); await step(5);
  const r = await p.evaluate(() => { const S = __dbg.solids, R = __dbg.player.rad, V = __dbg.THREE.Vector3, out = [];
    const st = S.filter(s => !s.bridge);   // the original solids: gaps between them (bridges, if any, are part of the collision being tested)
    for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) { const a = st[i], c = st[j], dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz), g = d - a.r - c.r; if (g <= -0.3 || g >= 2 * R + 0.3) continue;
      const m = a.r + (g > 0 ? g / 2 : g / 2); const sx = a.x + dx / d * m, sz = a.z + dz / d * m; let best = 0, worst = 0;
      for (let k = 0; k < 16; k++) { const an = k / 16 * 6.283, p = new V(sx, 0, sz); for (let f = 0; f < 60; f++) { p.x += Math.cos(an) * 4 / 30; p.z += Math.sin(an) * 4 / 30; __dbg.collide(p, R); }
        best = Math.max(best, Math.hypot(p.x - sx, p.z - sz)); for (const s of S) worst = Math.max(worst, s.r + R - Math.hypot(p.x - s.x, p.z - s.z)); }
      out.push({ at: [+sx.toFixed(2), +sz.toFixed(2)], gap: +g.toFixed(2), escape: +best.toFixed(2), inside: +worst.toFixed(2) }); }
    return out; });
  const traps = r.filter(q => q.escape < 1.5); console.log('gaps tested', r.length, 'traps', traps.length, JSON.stringify(traps)); console.log('deepest end inside a solid', Math.max(...r.map(q => q.inside)).toFixed(2), 'm');
  console.log('errors', errs.length, errs.slice(0, 2)); await b.close(); })();
