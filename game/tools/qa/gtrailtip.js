// trail ribbon head (the blade vertex it follows) vs the tip of the weapon actually drawn, per weapon, attack 1
const { open } = require('./lib');
(async () => { const { b, p, step } = await open({ query: '?fixed', width: 300, height: 300 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await step(10);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0;
    window.__tt = () => { const P = __dbg.player, T = __dbg.THREE, tr = __dbg.trail; P.root.updateMatrixWorld(true); let hb; P.model.traverse(o => { if (o.isBone && /^palmR_/.test(o.name)) hb = o; }); const h = new T.Vector3().setFromMatrixPosition(hb.matrixWorld);
      const W = []; P.model.traverse(o => { if (!o.isMesh) return; let vis = true, onBone = false; for (let a = o; a; a = a.parent) { if (!a.visible) vis = false; if (a.isBone) onBone = true; } if (o.isSkinnedMesh) onBone = o.skeleton.bones.length === 1; if (vis && onBone) W.push(o); });
      let far = null, fd = -1; const v = new T.Vector3(); for (const o of W) { if (o.isSkinnedMesh) o.skeleton.update(); const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i += 3) { v.fromBufferAttribute(q, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); const d = v.distanceTo(h); if (d > fd) { fd = d; far = v.clone(); } } }
      const t = tr.tipWorld(new T.Vector3()).clone(); return { on: +tr.on.toFixed(2), gap: +(t.distanceTo(far) * 100).toFixed(1), len: +(fd * 100).toFixed(0), tlen: +(t.distanceTo(h) * 100).toFixed(0), n: W.map(o => o.name).join('+') }; }; });
  for (const [kind, v] of [['gs', 0], ['mace', 6], ['scythe', 9]]) {
    await p.evaluate(v => { const u = __dbg.ui; for (let i = 0; i < 40 && !u.INV.find(i => i && i.base === 'weapon'); i++) u.give(4); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = v; u.EQ.weapon = it; u.recalc(); const P = __dbg.player; P.pos.set(0, 0, 0); P.st = 'idle'; }, v); await step(40);
    await p.evaluate(() => __dbg.strike(0)); const R = []; for (let f = 0; f < 36; f++) { await step(1); R.push(await p.evaluate(() => __tt())); }
    const on = R.filter(r => r.on > 0.1); console.log(kind, 'meshes', R[0].n, '| weapon reach', R[0].len, 'cm, trail point reach', R[0].tlen, 'cm | while trail on (', on.length, 'frames): gap max', Math.max(0, ...on.map(r => r.gap)), 'cm, median', on.map(r => r.gap).sort((a, b) => a - b)[on.length >> 1]); await step(40); }
  await b.close(); })();
