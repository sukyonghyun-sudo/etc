// R180 (K178): the pool of bile. Its torn edge must still run where the harm begins, it must not be a smooth oval, its program must be ready before the first pool, and it must still hurt.
// node game/tools/qa/gbile.js [&bileflat]   (&bileflat = the old smooth oval: must FAIL)
const { open } = require('./lib'); const q = process.argv[2] || '';
(async () => { const { b, p, errs } = await open({ query: '?fixed&hq&nosave&nostart' + q, width: 900, height: 600 });
  const r = await p.evaluate(() => { const D = __dbg, out = []; if (D.ui.title) D.ui.begin(false); D.holdWaves(1e9); for (const e of D.enemies.splice(0)) e.remove(); const P = D.player; P.pos.set(9, 0, 16); __step(40, 1 / 60); D.composer.render(0);
    const n0 = D.renderer.info.programs.length; for (let i = 0; i < 2; i++) D.bileAt(P.pos.clone().add(new D.THREE.Vector3(i * 6, 0, 0))); const h0 = P.hp; __step(40, 1 / 60); D.composer.render(0); const n1 = D.renderer.info.programs.length;
    for (const o of D.BILE) { const t = o.m.material.map.image, N = t.width; let d = t.data; if (!d) d = t.getContext('2d').getImageData(0, 0, N, N).data; const w = o.m.geometry.parameters.width * o.m.scale.x / 2, R = [];
      for (let k = 0; k < 180; k++) { const a = k / 180 * Math.PI * 2; let last = 0, gap = 0; for (let s = 0; s < 1; s += 0.004) { const x = Math.floor((0.5 + 0.5 * s * Math.cos(a)) * N), y = Math.floor((0.5 + 0.5 * s * Math.sin(a)) * N); if (d[(y * N + x) * 4 + 3] > 90) { if (gap < 0.02) last = s; } else gap += 0.004; } R.push(last * w / o.r); }
      const m = R.reduce((x, y) => x + y) / 180, rough = R.reduce((x, y, i) => x + Math.abs(y - R[(i + 6) % 180]), 0) / 180; out.push({ mean: +m.toFixed(3), min: +Math.min(...R).toFixed(3), max: +Math.max(...R).toFixed(3), rough: +rough.toFixed(3) }); }
    return { out, prog: n1 - n0, lost: h0 - P.hp }; });
  const ok = r.out.length === 2 && r.out.every(o => o.mean > 0.88 && o.mean < 1.1 && o.min > 0.78 && o.max < 1.3 && o.rough > 0.03) && r.prog === 0 && r.lost > 0 && !errs.length;
  console.log(JSON.stringify(r), 'errors', errs.length, ok ? 'PASS' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
