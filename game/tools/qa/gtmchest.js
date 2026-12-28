// Templar Death clip: chest position in the enemy's own frame (x side, z forward) and hips height over time, for the knock-down table (KD fc/fe/rc/re). usage: node gtmchest.js [query]
const { open } = require('./lib'); const [, , Q] = process.argv;
(async () => { const { b, p, errs, step } = await open({ query: Q || '?fixed', width: 500, height: 500 }); await step(8);
  const r = await p.evaluate(() => { const T = __dbg.THREE, e = __dbg.spawnEnemy('templar'); const by = {}; e.model.traverse(o => { by[o.name] = o; });
    const C = (by.mixamorigSpine2_04 || by.Spine), P = (by.mixamorigHips_01 || by.Hips), Hd = (by.mixamorigHead_06 || by.Head), c = e.clip('Death'), mx = new T.AnimationMixer(e.model), a = mx.clipAction(c); a.play(); const rows = [];
    for (let t = 0; t <= c.duration + 1e-6; t += 0.1) { mx.setTime(t); e.root.updateMatrixWorld(true); const v = e.root.worldToLocal(C.getWorldPosition(new T.Vector3())), h = e.root.worldToLocal(Hd.getWorldPosition(new T.Vector3())), hp = e.root.worldToLocal(P.getWorldPosition(new T.Vector3()));
      rows.push(t.toFixed(1) + ' chest ' + v.x.toFixed(2) + ',' + v.z.toFixed(2) + ' headY ' + h.y.toFixed(2) + ' hipY ' + hp.y.toFixed(2)); } return rows; });
  console.log(r.join('\n')); console.log('errors', errs.length); await b.close(); })();
