// Head against shoulders (12-12 user DM 20:05): joint heights and depths in the hero's frame in the gallery idle, and in the bind pose. usage: node gneck.js
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed', width: 700, height: 600 }); await step(8); await p.click('#tgal'); await step(10);
  const r = await p.evaluate(() => { const T = __dbg.THREE, L = __dbg.LOOK, pl = __dbg.player; pl.model.updateMatrixWorld(true); const inv = pl.root.matrixWorld.clone().invert();
    const sm = L.helmet.meshes.find(m => m.isSkinnedMesh), sk = sm.skeleton, out = { names: sk.bones.map(b => b.name).join(' ') }, want = /^(spine|neck|head|clavicle|upperarm|hips|pelvis|chest)/i;
    out.posed = sk.bones.filter(b => want.test(b.name)).map(b => { const v = b.getWorldPosition(new T.Vector3()).applyMatrix4(inv); return [b.name, +v.y.toFixed(3), +v.z.toFixed(3)]; });
    const toW = pl.root.matrixWorld.clone().invert().multiply(sm.matrixWorld).multiply(sm.bindMatrix.clone().invert());   // not used: bind in mesh space
    out.bind = sk.bones.map((b, i) => [b.name, sk.boneInverses[i]]).filter(x => want.test(x[0])).map(([n, m]) => { const v = new T.Vector3().setFromMatrixPosition(m.clone().invert()); return [n, +v.y.toFixed(3), +v.z.toFixed(3)]; });
    return out; });
  console.log(r.names); console.log('posed (hero frame, m):'); for (const x of r.posed) console.log(' ', x.join(' ')); console.log('bind (skeleton space):'); for (const x of r.bind) console.log(' ', x.join(' '));
  console.log('errors', errs.length); await b.close(); })();
