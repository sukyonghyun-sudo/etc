// W2 stances (12-12): the hero's whole body per weapon kind, standing guard and running, from the front three-quarter and the side (free camera, no HUD),
// plus pelvis / chest / hands heights and the weapon tip, to compare postures. usage: node gstance.js [out dir] [kinds] ; TAG=name prefixes the files
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/stance/'; fs.mkdirSync(O, { recursive: true });
const KINDS = (process.argv[3] || 'gs,mace,scythe').split(','), TAG = process.env.TAG || 'now';
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 600, height: 760 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const h = document.getElementById('hud'); if (h) h.style.display = 'none';
    const T = __dbg.THREE; window.__gcam = new T.PerspectiveCamera(30, 600 / 760, 0.05, 60);
    window.__shoot = (dir, dist) => { const P = __dbg.player, T = __dbg.THREE; P.root.updateMatrixWorld(true); const m = P.pos.clone().add(new T.Vector3(0, 1.0, 0)); const ry = P.root.rotation.y, d = new T.Vector3(...dir);
      const w = new T.Vector3(Math.cos(ry) * d.x + Math.sin(ry) * d.z, d.y, -Math.sin(ry) * d.x + Math.cos(ry) * d.z).normalize(); __gcam.position.copy(m).addScaledVector(w, dist); __gcam.lookAt(m); __dbg.renderer.setRenderTarget(null); __dbg.renderer.render(__dbg.scene, __gcam); };
    window.__meas = () => { const P = __dbg.player, r = P.rig, t = r.tk, T = __dbg.THREE; P.root.updateMatrixWorld(true); const ry = P.root.rotation.y; const loc = o => { const v = new T.Vector3().setFromMatrixPosition(o.matrixWorld).sub(P.pos); return [+(Math.cos(ry) * v.x - Math.sin(ry) * v.z).toFixed(2), +v.y.toFixed(2), +(Math.sin(ry) * v.x + Math.cos(ry) * v.z).toFixed(2)]; };
      return { chest: loc(r.chest), head: loc(r.head), hip: loc(t.legL.parent), palmR: loc(t.palmR), palmL: loc(t.palmL), footL: loc(t.footL), footR: loc(t.footR) }; }; });
  const VIEWS = [['front34', [0.6, 0.12, 1]], ['front34R', [-0.6, 0.12, 1]], ['front', [0, 0.1, 1]], ['side', [-1, 0.08, 0]], ['game', null]];
  for (const kind of KINDS) {
    const v = { gs: 0, mace: 6, scythe: 9 }[kind]; await p.evaluate(v => { const u = __dbg.ui; u.give(12); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = v; u.EQ.weapon = it; u.recalc(); }, v); await step(10);
    for (const mode of ['idle', 'run']) {
      await p.evaluate(() => { const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.vel.set(0, 0, 0); }); await step(40);
      if (mode === 'run') for (let i = 0; i < 40; i++) { await p.evaluate(() => { const P = __dbg.player; P.pos.set(0, 0, 0); P.vel.set(0, 0, 4.8); }); await step(1); }
      console.log(kind, mode, JSON.stringify(await p.evaluate(() => __meas())));
      for (const [vn, dir] of VIEWS) { await p.evaluate(([d]) => { if (d) return __shoot(d, 4.6); const c = __dbg.camera, P = __dbg.player; const g = __gcam.clone(); g.fov = 34; g.position.copy(P.pos).add(new __dbg.THREE.Vector3(0, 7.5, -6.5)); g.lookAt(P.pos.clone().add(new __dbg.THREE.Vector3(0, 0.9, 0))); g.updateProjectionMatrix(); __dbg.renderer.render(__dbg.scene, g); }, [dir]); await p.screenshot({ path: `${O}${TAG}_${kind}_${mode}_${vn}.png` }); } } }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
