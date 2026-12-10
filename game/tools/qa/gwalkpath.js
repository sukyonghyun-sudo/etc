// Hip and foot forward positions (z) through a hero clip, to see whether the clip walks in place. usage: node gwalkpath.js "MG Walk" [step]
const { open } = require('./lib'); const clip = process.argv[2], ST = +(process.argv[3] || 0.1);
(async () => { const { b, p, errs } = await open({ query: '?fixed&nostart' });
  const r = await p.evaluate(async ({ clip, ST }) => { const P = __dbg.player, V = new __dbg.THREE.Vector3(), out = []; let hb = null; const ft = [];
    P.model.traverse(o => { if (/^spine.1_013$/.test(o.name)) hb = o; if (/^foot[LR]_0/.test(o.name)) ft.push(o); });
    P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.st = 'qa'; P.play(clip, true, 0, 0); const d = P.cur.getClip().duration;
    for (let t = 0; t <= d + 1e-6; t += ST) { P.cur.time = Math.min(t, d - 1e-4); P.mx.update(0); P.root.updateMatrixWorld(true);
      const h = V.setFromMatrixPosition(hb.matrixWorld); const row = [t.toFixed(2), h.z.toFixed(2), h.y.toFixed(2)]; for (const f of ft) { V.setFromMatrixPosition(f.matrixWorld); row.push(V.z.toFixed(2) + '/' + V.y.toFixed(2)); } out.push(row.join(' ')); }
    return { d, out, ft: ft.map(f => f.name) }; }, { clip, ST });
  console.log(clip, 'dur', r.d.toFixed(2), 't hipZ hipY', r.ft.join(' ')); console.log(r.out.join('\n')); console.log('errors', errs.length); await b.close(); })();
