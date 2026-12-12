// Gravedigger's spade, every vertex on his right side: how far each moves against the right hand through every clip (rigid = constant). 12-13 user DM 02:35.
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed', width: 400, height: 400 }); await step(8);
  const r = await p.evaluate(() => { __dbg.holdWaves(); const T = __dbg.THREE, e = __dbg.spawnEnemy('digger'); e.pos.set(0, 0, 9); e.st = 'gal'; let sk = null, h = null;
    e.model.traverse(o => { if (o.isSkinnedMesh) sk = o; if (!h && o.isBone && /RightHand$/.test(o.name)) h = o; });
    const P = sk.geometry.attributes.position, SI = sk.geometry.attributes.skinIndex, SW = sk.geometry.attributes.skinWeight, bb = new T.Box3().setFromBufferAttribute(P), H = bb.max.y - bb.min.y, W = bb.max.x - bb.min.x, v = new T.Vector3(), hp = new T.Vector3();
    const ids = []; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if ((v.x - bb.min.x) / W < 0.2) ids.push(i); }
    const mn = new Float32Array(ids.length).fill(1e9), mx = new Float32Array(ids.length).fill(-1e9);
    for (const cl of e.tp.g.animations) { const m = new T.AnimationMixer(e.model), ac = m.clipAction(cl); ac.play();
      for (let k = 0; k <= 16; k++) { m.setTime(cl.duration * k / 16); e.model.updateMatrixWorld(true); sk.skeleton.update(); hp.setFromMatrixPosition(h.matrixWorld);
        ids.forEach((i, j) => { sk.getVertexPosition(i, v); sk.localToWorld(v); const d = v.distanceTo(hp); if (d < mn[j]) mn[j] = d; if (d > mx[j]) mx[j] = d; }); } ac.stop(); m.uncacheRoot(e.model); }
    // group the moving ones by bind height and main bone
    const bones = sk.skeleton.bones, G = {}; ids.forEach((i, j) => { const dv = mx[j] - mn[j]; v.fromBufferAttribute(P, i); const yb = Math.floor((v.y - bb.min.y) / H * 10); let bi = 0, bw = -1; for (let c = 0; c < 4; c++) if (SW.getComponent(i, c) > bw) { bw = SW.getComponent(i, c); bi = SI.getComponent(i, c); }
      const key = 'y' + yb + ' ' + bones[bi].name; const g = G[key] || (G[key] = { n: 0, moving: 0, dmax: 0 }); g.n++; if (dv > 0.03) g.moving++; g.dmax = Math.max(g.dmax, +dv.toFixed(2)); });
    return { n: ids.length, G }; });
  console.log(JSON.stringify(r, null, 0).replace(/\},/g, '},\n')); console.log('errors', errs.length); await b.close(); })();
