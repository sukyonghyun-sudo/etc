// Gallery sitting pose debug (12-12): after the leap and the hit, which procedural fields are left set and which leg bones differ from a fresh idle.
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 700, height: 700 });
  await step(8); await p.click('#tgal'); await step(10); await p.evaluate(() => { __dbg.gal.auto = false; });
  const snap = () => p.evaluate(() => { const P = __dbg.player; const o = {}; P.model.traverse(b => { if (b.isBone && /^(legL|leg2L|footL|legR|leg2R|footR|spine0|pelvis|_rootJoint)/.test(b.name)) o[b.name.replace(/mixamorig/, '')] = b.quaternion.toArray().map(x => +x.toFixed(2)).join(','); });
    const f = {}; for (const k of Object.keys(P)) { const v = P[k]; if (typeof v === 'number' && v !== 0 && Math.abs(v) < 1e6) f[k] = +v.toFixed(3); } return { o, f, lift: P.lift.rotation.toArray().slice(0, 3).map(x => +(+x).toFixed(2)), model: P.model.position.toArray().map(x => +x.toFixed(2)), mrot: P.model.rotation.toArray().slice(0, 3).map(x => +(+x).toFixed(2)) }; });
  await step(30); const A = await snap();
  await p.evaluate(() => document.querySelector('[data-gm="s3"]').click()); await step(70);
  await p.evaluate(() => document.querySelector('[data-gm="hit"]').click()); await step(30); const B = await snap(); await p.screenshot({ path: 'D:/claude-work/ashen-vale/_qa/galdbg_B.png' }); console.log('keys', Object.keys(A.o).length);
  console.log('lift', A.lift, B.lift, 'model pos', A.model, B.model, 'model rot', A.mrot, B.mrot);
  for (const k in A.o) if (A.o[k] !== B.o[k]) console.log('bone', k, A.o[k], '->', B.o[k]);
  const keys = new Set([...Object.keys(A.f), ...Object.keys(B.f)]); for (const k of keys) if (A.f[k] !== B.f[k]) console.log('field', k, A.f[k], '->', B.f[k]);
  console.log('errors', errs.length); await b.close(); })();
