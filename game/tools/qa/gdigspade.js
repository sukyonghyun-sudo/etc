// The digger's spade length through every clip (12-13 user DM 00:40 "the spade stretches like gum"): two spade points (blade tip, shaft by the fist),
// their distance each 1/10 of every clip; a rigid spade keeps it. usage: node gdigspade.js [query]
const { open } = require('./lib'); const [, , Q] = process.argv;
(async () => { const { b, p, errs, step } = await open({ query: Q || '?fixed', width: 400, height: 400 }); await step(8);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(10);
  const r = await p.evaluate(() => { const T = __dbg.THREE, e = __dbg.spawnEnemy('digger'); e.pos.set(0, 0, 9); e.st = 'gal'; let sk = null; e.model.traverse(o => { if (o.isSkinnedMesh) sk = o; }); e.model.updateMatrixWorld(true);
    const g = sk.geometry, P = g.attributes.position, v = new T.Vector3(), out = {};
    // the spade in the bind pose: the right side below the fist, in the mesh's own (bind) units: the lowest vertex far out to the right, and the one nearest the fist on that side
    const bb = new T.Box3().setFromBufferAttribute(P), H = bb.max.y - bb.min.y, W = bb.max.x - bb.min.x; let tip = -1, top = -1, ty = 1e9, hy = -1e9;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const x = (v.x - bb.min.x) / W, y = (v.y - bb.min.y) / H; if (x < 0.18 && y < 0.03 + 0.0 && v.y < ty) { ty = v.y; tip = i; } if (x < 0.2 && y > 0.3 && y < 0.4 && v.y > hy) { hy = v.y; top = i; } }
    const a = new T.Vector3(), c = new T.Vector3(); const dist = () => { sk.getVertexPosition(tip, a); sk.getVertexPosition(top, c); return a.distanceTo(c); };
    for (const n of ['Idle', 'Walk', 'Attack', 'Fling', 'Summon', 'Death']) { const cl = e.clip(n), mx = new T.AnimationMixer(e.model), ac = mx.clipAction(cl); ac.play(); const ds = [];
      for (let k = 0; k <= 10; k++) { mx.setTime(cl.duration * k / 10); e.model.updateMatrixWorld(true); ds.push(dist()); } ac.stop(); mx.uncacheRoot(e.model);
      out[n] = [Math.min(...ds), Math.max(...ds)].map(x => +x.toFixed(3)); }
    return { tip, top, out }; });
  console.log(JSON.stringify(r)); console.log('errors', errs.length); await b.close(); })();
