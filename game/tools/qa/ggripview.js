// Weapon grip close-ups (12-12, WEAPON MASTERY W1): for each weapon kind the hero is put in a pose (guard idle, run, each strike at the top of the wind-up,
// the impact and the carry-through) and the scene is drawn straight from a free camera aimed at the hands, from the front, the right side and above-left
// (no post effects, so the edges are plain). Also measures, per pose, how far each palm is from the weapon's grip line. Writes one sheet per weapon.
// usage: node ggripview.js [out dir] [kinds=gs,mace,scythe]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/grip/'; fs.mkdirSync(O, { recursive: true });
const KINDS = (process.argv[3] || 'gs,mace,scythe').split(',');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 900, height: 900 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; document.getElementById('hud') && (document.getElementById('hud').style.display = 'none');
    const T = __dbg.THREE; window.__gcam = new T.PerspectiveCamera(30, 1, 0.05, 50);
    window.__shoot = (dir, dist) => { const P = __dbg.player, r = P.rig, T = __dbg.THREE; P.root.updateMatrixWorld(true); const a = new T.Vector3().setFromMatrixPosition(r.tk.palmR.matrixWorld), c = new T.Vector3().setFromMatrixPosition(r.tk.palmL.matrixWorld), m = a.clone().add(c).multiplyScalar(0.5);
      const ry = P.root.rotation.y, d = new T.Vector3(...dir); const w = new T.Vector3(Math.cos(ry) * d.x + Math.sin(ry) * d.z, d.y, -Math.sin(ry) * d.x + Math.cos(ry) * d.z).normalize();
      __gcam.position.copy(m).addScaledVector(w, dist); __gcam.lookAt(m); __dbg.renderer.setRenderTarget(null); __dbg.renderer.render(__dbg.scene, __gcam); }; });
  const VIEWS = [['front', [0, 0.15, 1]], ['right', [-1, 0.1, 0.1]], ['above-left', [0.7, 0.8, 0.3]]];
  for (const kind of KINDS) {
    const v = { gs: 0, mace: 6, scythe: 9 }[kind]; await p.evaluate(v => { const u = __dbg.ui; u.give(12); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = v; u.EQ.weapon = it; u.recalc(); }, v); await step(10);
    const poses = [['idle', null], ['run', null]]; for (let s = 0; s < 3; s++) poses.push([`atk${s + 1} top`, [s, 'top']], [`atk${s + 1} impact`, [s, 'hit']], [`atk${s + 1} carry`, [s, 'carry']]);
    const shots = [], meas = [];
    for (const [name, at] of poses) {
      await p.evaluate(() => { const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.vel.set(0, 0, 0); }); await step(30);
      if (name === 'run') continue;
      if (at) { const [s, ph] = at; await p.evaluate(s => __dbg.strike(s), s); const a = await p.evaluate(s => { const A = __dbg.ATK[s]; return { hit: A.hit, tB: A.sw.tB, tC: A.sw.tC }; }, s);
        const target = ph === 'top' ? a.hit - a.tB : ph === 'hit' ? a.hit : a.hit + a.tC; for (let i = 0; i < 60; i++) { const t = await p.evaluate(() => { const P = __dbg.player; P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; return P.atkT; }); if (t >= target) break; await step(1); } }
      meas.push([name, await p.evaluate(() => { const P = __dbg.player, r = P.rig, T = __dbg.THREE; P.root.updateMatrixWorld(true); const sw = r.sword.matrixWorld, inv = sw.clone().invert();
        const f = o => { const q = new T.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv); return [+q.x.toFixed(3), +q.y.toFixed(3), +q.z.toFixed(3)]; }; const sc = new T.Vector3().setFromMatrixScale(sw).x;
        return { R: f(r.tk.palmR), L: f(r.tk.palmL), unit: +sc.toFixed(3) }; })]);
      for (const [vn, dir] of VIEWS) { await p.evaluate(([dir]) => __shoot(dir, 1.25), [dir]); const fn = `${kind}_${name.replace(/ /g, '_')}_${vn}.png`; await p.screenshot({ path: O + fn }); shots.push(fn); } }
    fs.writeFileSync(O + kind + '_list.json', JSON.stringify({ shots, meas, cols: VIEWS.length }, null, 1));
    console.log(kind); for (const [n, m] of meas) console.log('  ', n.padEnd(12), 'palm R in grip frame', JSON.stringify(m.R), ' L', JSON.stringify(m.L), ' (1 unit =', m.unit, 'm)'); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
