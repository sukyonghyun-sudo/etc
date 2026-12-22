// 12-23 dual blades (user DM 02:28): the hero with a sword in each fist. Equips a dual-blade item (v 12) and photographs: the game camera (far), and close-ups (front,
// side, back, hands at DIST m) standing, running and at chosen moments of the five strikes; prints each fist's distance to its own handle line and the hero's measures.
// usage: [AV_PAGE=game/index_w.html] [Q=&dualflip=1] [DIST=1.5] [HAND=R|L: centred on that fist] [STRIKES=0,1,2,3,4] [FAR=1] node gdual.js outDir
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
const DIST = +(process.env.DIST || 1.5), VIEWS = [['f', [0.15, 0.2, 1]], ['s', [1, 0.15, 0.1]], ['b', [-0.2, 0.25, -1]]], STR = (process.env.STRIKES || '0,1,2,3,4').split(',').map(Number);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (process.env.Q || ''), width: 640, height: 640 }); await p.evaluate(([w, r, c]) => { window.__WV = w; window.__RAR = r; window.__CH = c; }, [+(process.env.WV || 12), process.env.RAR == null ? null : +process.env.RAR, process.env.CHEST == null ? null : +process.env.CHEST]);   // 12-23: WV weapon number, RAR rarity 0-3, CHEST chest look 0-5 (4-5 need Q=&sets)
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; window.__gcam = new __dbg.THREE.PerspectiveCamera(32, 1, 0.02, 60);
    const u = __dbg.ui; for (let i = 0; i < 40 && !u.INV.find(i => i && i.base === 'weapon'); i++) u.give(4); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = +(window.__WV ?? 12); if (window.__RAR != null) it.rar = window.__RAR; u.EQ.weapon = it; if (window.__CH != null) { let c = null; for (let i = 0; i < 80 && !c; i++) { u.give(4); c = u.INV.find(x => x && x.base === 'chest' && x !== it); } c.v = window.__CH; u.EQ.chest = c; } u.recalc(); const P = __dbg.player; P.pos.set(0, 0, 0); P.st = 'idle'; });
  await step(40);
  const info = await p.evaluate(() => { const P = __dbg.player, T = __dbg.THREE, W = __dbg.WPN, r = P.rig, t = r.tk; P.root.updateMatrixWorld(true); const v = o => new T.Vector3().setFromMatrixPosition(o.matrixWorld), f = x => +x.toFixed(3);
    const bb = new T.Box3().setFromObject(P.model); const sR = v(t.upperarmR), sL = v(t.upperarmL), ry = P.root.rotation.y, hero = q => { const d = q.clone().sub(P.pos); return [f(Math.cos(ry) * d.x - Math.sin(ry) * d.z), f(d.y), f(Math.sin(ry) * d.x + Math.cos(ry) * d.z)]; };
    const L = h => { const b = new T.Box3().setFromObject(h); return f(b.getSize(new T.Vector3()).length()); };
    return { kind: W.kind, height: f(bb.max.y - bb.min.y), shR: hero(sR), shL: hero(sL), jointScale: f(r.sword.matrixWorld.getMaxScaleOnAxis()), lenR: L(W.m.dual), lenL: L(W.m.dualL), visR: W.m.dual.visible, visL: W.m.dualL.visible, atk: __dbg.ATK.length }; });
  console.log(JSON.stringify(info));
  // each fist (palm joint and the middle finger's root) to its own sword's handle line, and along it from the grip's middle (m)
  const gap = n => p.evaluate(n => { const P = __dbg.player, T = __dbg.THREE, W = __dbg.WPN, r = P.rig; P.root.updateMatrixWorld(true); const f = x => +x.toFixed(3);
    const one = (palm, J) => { J.updateWorldMatrix(true, false); const M = J.matrixWorld, c = new T.Vector3(0.007, 0, 0.047).applyMatrix4(M), a = new T.Vector3().setFromMatrixColumn(M, 1).normalize(); let mid = null; palm.traverse(o => { if (!mid && o.isBone && /^middle2/i.test(o.name)) mid = o; });
      const q = new T.Vector3().setFromMatrixPosition((mid || palm).matrixWorld).lerp(new T.Vector3().setFromMatrixPosition(palm.matrixWorld), 0.5), d = q.clone().sub(c), al = d.dot(a); return [f(d.addScaledVector(a, -al).length()), f(al)]; };
    const R = one(r.tk.palmR, r.sword), L = one(r.tk.palmL, W.jL); return n + ' R off/along ' + R + '  L off/along ' + L + '  st ' + P.st + ' ' + P.curName; }, n).then(console.log);
  const shot = async n => { await gap(n); for (const [vn, dir] of VIEWS) { await p.evaluate(av => { const dir = av.slice(0, 3), D = av[3]; const P = __dbg.player, T = __dbg.THREE, t = P.rig.tk; P.root.updateMatrixWorld(true);
      const hR = new T.Vector3().setFromMatrixPosition(t.palmR.matrixWorld), hL = new T.Vector3().setFromMatrixPosition(t.palmL.matrixWorld), c = av[4] === 'R' ? hR : av[4] === 'L' ? hL : hR.clone().lerp(hL, 0.5); const ry = P.root.rotation.y, w = new T.Vector3(Math.cos(ry) * dir[0] + Math.sin(ry) * dir[2], dir[1], -Math.sin(ry) * dir[0] + Math.cos(ry) * dir[2]).normalize();
      __gcam.position.copy(c).addScaledVector(w, D); __gcam.lookAt(c); __dbg.renderer.render(__dbg.scene, __gcam); }, [dir, DIST, process.env.HAND || ''].flat()); await p.screenshot({ path: `${O}/${n}_${vn}.png` }); }
    if (process.env.FAR) { await step(1); await p.screenshot({ path: `${O}/${n}_far.png` }); } };
  await shot('idle');
  await p.keyboard.down('KeyW'); await step(24); await shot('run'); await p.keyboard.up('KeyW'); await step(40);
  for (const c of STR) { await p.evaluate(c => { const P = __dbg.player; P.pos.set(0, 0, 0); __dbg.strike(c); }, c); const a = await p.evaluate(() => { const a = __dbg.ATK[__dbg.player.combo]; return [a.hit, a.end]; });
    const ts = [0.5 * a[0], a[0] - 0.05, a[0], a[0] + 0.1]; let tt = 0; for (const [i, t] of ts.entries()) { const fr = Math.max(1, Math.round((t - tt) * 60)); await step(fr, 1 / 60); tt += fr / 60; await shot(`s${c}_${i}`); } await step(50); }
  console.log('errors', errs.length, errs.slice(0, 4).join(' / ')); await b.close(); })();
