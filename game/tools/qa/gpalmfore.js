// 12-22 user DM 17:49: the palm is not a child of the forearm (armR_053 -> armR_end_093 only), so the hand IK and the arm IK place them apart. Per pose: how far the
// palm joint sits from where the forearm would carry it (cm, against the bind pose) and the palm's turn away from the forearm (deg). usage: node game/tools/qa/gpalmfore.js "<query>"
const { open } = require('./lib'); const [, , QX = ''] = process.argv;
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + QX, width: 640, height: 360 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400);
  await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(30); await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; }); await step(20);
  const r = await p.evaluate(() => { const T = __dbg.THREE, P = __dbg.player, am = __dbg.LOOK.arms.meshes.find(o => o.isSkinnedMesh), sk = am.skeleton, B = n => sk.bones.find(b => b.name.startsWith(n));
    const S = { R: { fa: B('armR_053'), pa: B('palmR') }, L: { fa: B('armL_028'), pa: B('palmL') } }; const par = s => S[s].pa.parent ? S[s].pa.parent.name : '-';
    const Mf = new T.Matrix4(), Mp = new T.Matrix4(), pos = new T.Vector3(), q = new T.Quaternion(), sc = new T.Vector3();
    const gap = s => { const f = S[s].fa, pa = S[s].pa, kf = sk.bones.indexOf(f), kp = sk.bones.indexOf(pa); Mf.multiplyMatrices(f.matrixWorld, sk.boneInverses[kf]); Mp.multiplyMatrices(pa.matrixWorld, sk.boneInverses[kp]);
      const bindP = new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(sk.boneInverses[kp]).invert()); const viaF = bindP.clone().applyMatrix4(Mf), real = new T.Vector3().setFromMatrixPosition(pa.matrixWorld); const sc0 = new T.Vector3(); am.matrixWorld.decompose(pos, q, sc0);
      const qf = new T.Quaternion(), qp = new T.Quaternion(); Mf.decompose(pos, qf, sc); Mp.decompose(pos, qp, sc); const ang = 2 * Math.acos(Math.min(1, Math.abs(qf.clone().invert().multiply(qp).w))) * 180 / Math.PI;
      const qr = qp.clone().multiply(qf.clone().invert()), e2 = f.children.find(c => c.isBone), ax = new T.Vector3().setFromMatrixPosition(e2.matrixWorld).sub(new T.Vector3().setFromMatrixPosition(f.matrixWorld)).normalize();
      const pj = qr.x * ax.x + qr.y * ax.y + qr.z * ax.z; let tw = 2 * Math.atan2(pj, qr.w) * 180 / Math.PI; if (tw > 180) tw -= 360; if (tw < -180) tw += 360; const qt = new T.Quaternion(ax.x * pj, ax.y * pj, ax.z * pj, qr.w).normalize(), qs = qr.clone().multiply(qt.invert()), sw = 2 * Math.acos(Math.min(1, Math.abs(qs.w))) * 180 / Math.PI;
      return [+(viaF.distanceTo(real) * 100).toFixed(1), +ang.toFixed(0), +tw.toFixed(0), +sw.toFixed(0)]; };
    const out = { parents: { R: par('R'), L: par('L') }, rows: [] }; P.root.updateMatrixWorld(true); out.rows.push(['idle', gap('R'), gap('L')]);
    for (const c of [0, 1, 2]) { P.combo = c; __dbg.strike(c); for (let i = 0; i < 46; i++) { __step(1, 1 / 60); if (i % 9 === 8) { P.root.updateMatrixWorld(true); out.rows.push(['s' + c + '@' + (i + 1), gap('R'), gap('L')]); } } for (let i = 0; i < 40; i++) __step(1, 1 / 60); }
    for (let i = 0; i < 20; i++) { __dbg.press && 0; } return out; });
  console.log('palm parents', JSON.stringify(r.parents)); for (const x of r.rows) console.log(x[0].padEnd(8), 'R turn', x[1][1], '= twist', x[1][2], '+ bend', x[1][3], '| L turn', x[2][1], '= twist', x[2][2], '+ bend', x[2][3]); console.log('errors', errs.length); await b.close(); })();
