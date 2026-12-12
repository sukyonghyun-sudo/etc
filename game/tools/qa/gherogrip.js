// The hero's hands on each weapon kind, close (12-13 audit after the user's 04:04 photo of an enemy's floating sword): greatsword, mace, scythe; standing,
// running and three moments of the first strike, the hands seen from 1.1 m, front and side. usage: node gherogrip.js outDir
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 500, height: 500 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  const hb = await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; window.__gcam = new __dbg.THREE.PerspectiveCamera(30, 1, 0.02, 60); const N = []; __dbg.player.model.traverse(o => { if (o.isBone) N.push(o.name); }); return N.filter(n => /hand|wrist|arm/i.test(n)).join(','); });
  console.log('bones', hb);
  // each hand's end joint to the nearest point of the held weapon (visible rigid meshes hung on the skeleton), m
  const gap = n => p.evaluate(n => { const P = __dbg.player, T = __dbg.THREE; P.root.updateMatrixWorld(true); let hr = null, hl = null; const W = [], v = new T.Vector3(); P.model.traverse(o => { if (o.isBone && /^armR_end/.test(o.name)) hr = o; if (o.isBone && /^armL_end/.test(o.name)) hl = o; });
    P.model.traverse(o => { if (!o.isMesh || o.isSkinnedMesh) return; let vis = true, onBone = false; for (let a = o; a; a = a.parent) { if (!a.visible) vis = false; if (a.isBone) onBone = true; } if (vis && onBone) W.push(o); });
    const d = b => { if (!b) return null; const h = new T.Vector3().setFromMatrixPosition(b.matrixWorld); let best = Infinity; for (const o of W) { const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) best = Math.min(best, v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld).distanceTo(h)); } return isFinite(best) ? +best.toFixed(3) : null; };
    return n + ' right ' + d(hr) + ' left ' + d(hl) + ' (' + W.length + ' meshes)'; }, n).then(console.log);
  const shot = async n => { await gap(n); for (const [vn, dir] of [['f', [0.2, 0.25, 1]], ['s', [1, 0.2, 0.1]]]) { await p.evaluate(dir => { const P = __dbg.player, T = __dbg.THREE; P.root.updateMatrixWorld(true); let hr = null, hl = null; P.model.traverse(o => { if (!o.isBone) return; if (/^armR_end/.test(o.name)) hr = o; if (/^armL_end/.test(o.name)) hl = o; });
      const a = new T.Vector3().setFromMatrixPosition(hr.matrixWorld), c = hl ? a.clone().lerp(new T.Vector3().setFromMatrixPosition(hl.matrixWorld), 0.5) : a; const ry = P.root.rotation.y, w = new T.Vector3(Math.cos(ry) * dir[0] + Math.sin(ry) * dir[2], dir[1], -Math.sin(ry) * dir[0] + Math.cos(ry) * dir[2]).normalize();
      __gcam.position.copy(c).addScaledVector(w, 1.1); __gcam.lookAt(c); __dbg.renderer.render(__dbg.scene, __gcam); }, dir); await p.screenshot({ path: `${O}/${n}_${vn}.png` }); } };
  for (const [kind, v] of [['gs', 0], ['mace', 6], ['scythe', 9]]) {
    await p.evaluate(v => { const u = __dbg.ui; for (let i = 0; i < 40 && !u.INV.find(i => i && i.base === 'weapon'); i++) u.give(4); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = v; u.EQ.weapon = it; u.recalc(); const P = __dbg.player; P.pos.set(0, 0, 0); P.st = 'idle'; }, v); await step(30);
    await shot(kind + '_idle');
    await p.evaluate(() => __dbg.press('up')); await p.keyboard.down('KeyW'); await step(20); await shot(kind + '_run'); await p.keyboard.up('KeyW'); await step(20);
    await p.evaluate(() => __dbg.strike(0)); for (const [t, n] of [[4, 'a1'], [5, 'a2'], [5, 'a3']]) { await step(t); await shot(kind + '_' + n); } await step(40); }
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
