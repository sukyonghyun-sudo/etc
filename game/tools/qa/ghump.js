// Which part forms the high collar behind the head (12-12 20:05): the highest points behind the head, per part, across the helmet's width. usage: node ghump.js
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (process.argv[2] || ''), width: 600, height: 400 }); await step(8); await p.click('#tgal'); await step(10);
  const r = await p.evaluate(() => { const T = __dbg.THREE, L = __dbg.LOOK, pl = __dbg.player; pl.model.updateMatrixWorld(true); const inv = pl.root.matrixWorld.clone().invert(), v = new T.Vector3();
    const hd = pl.rig.head.getWorldPosition(new T.Vector3()).applyMatrix4(inv), out = { head: hd.toArray().map(x => +x.toFixed(3)) };
    for (const n of ['body', 'arms', 'clothes', 'helmet']) { const prof = {}; for (const m of L[n].meshes) { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv);
      if (v.z > hd.z - 0.04) continue; const bx = Math.round((v.x - hd.x) / 0.05); if (Math.abs(bx) > 4) continue; prof[bx] = Math.max(prof[bx] ?? -9, v.y); } }
      out[n] = Object.keys(prof).sort((a, b) => a - b).map(k => k * 5 + 'cm:' + prof[k].toFixed(3)).join(' '); }
    return out; });
  console.log(JSON.stringify(r, null, 1)); console.log('errors', errs.length); await b.close(); })();
