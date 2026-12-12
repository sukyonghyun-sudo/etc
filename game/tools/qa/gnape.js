// The back of the head (12-12 user DM 20:05 "the back of the head looks driven into the body"): the hero standing, plate cuirass; for each helmet,
// in the hero's own frame: how far the back plate's collar rises over the helmet's back (the part of the helmet's back hidden behind it), how deep the
// helmet's back points sit inside the back plate's surface, and close-ups from behind, behind-left, the side and above-behind (the game camera).
// usage: node gnape.js outDir [query]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (process.argv[3] || ''), width: 700, height: 900 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  const setTo = async (k, l) => { for (let i = 0; i < 13; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === l) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } throw new Error('no ' + l); };
  await setTo('rar', '희귀'); await setTo('chest', '판금 흉갑');
  const meas = () => p.evaluate(() => { const T = __dbg.THREE, L = __dbg.LOOK, pl = __dbg.player; pl.model.updateMatrixWorld(true); const inv = pl.root.matrixWorld.clone().invert(), v = new T.Vector3();
    const pts = (objs, all) => { const P = []; for (const o of objs) o.traverse(m => { if (!m.isMesh) return; let vis = true, n = m; while (n) { if (!n.visible) vis = false; n = n.parent; } if (!vis && !all) return; const q = m.geometry.attributes.position;
      for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); P.push(v.clone()); } }); return P; };
    const H = pts(L.helmet.meshes.concat(Object.values(__dbg.HELM.m))), B = pts(L.body.meshes, true).concat(pts(L.arms.meshes, true));
    const hb = new T.Box3().setFromPoints(H), hc = hb.getCenter(new T.Vector3()), hh = hb.max.y - hb.min.y;
    // the hero faces +z in his own frame: his back is -z. Back plate / pauldron points behind the helmet's centre, within the helmet's width
    const behind = B.filter(q => q.z < hc.z && Math.abs(q.x - hc.x) < (hb.max.x - hb.min.x) * 0.5); const collar = behind.reduce((m, q) => Math.max(m, q.y), -1e9);
    // helmet back points (behind its centre): how many are inside the plate, i.e. a plate point lies further back (more -z) at nearly the same x, y
    const back = H.filter(q => q.z < hc.z - (hb.max.z - hb.min.z) * 0.15); let inside = 0, deep = 0;
    for (const q of back) { let zmin = 1e9; for (const r of behind) if (Math.abs(r.x - q.x) < 0.025 && Math.abs(r.y - q.y) < 0.025) zmin = Math.min(zmin, r.z); if (zmin < q.z) { inside++; deep = Math.max(deep, q.z - zmin); } }
    return { helmBottom: hb.min.y, helmTop: hb.max.y, helmBackZ: hb.min.z, collar, hidden: (collar - hb.min.y) / hh, inside: inside / Math.max(1, back.length), deep }; });
  for (const [n, l] of [['h0', '통투구'], ['h1', '바서닛'], ['h2', '뿔 달린 면갑'], ['h3', '텅 빈 왕관']]) { await setTo('helm', l); await step(4); const r = await meas(); const f = x => x.toFixed(3);
    console.log(n, 'helm', f(r.helmBottom), '-', f(r.helmTop), '| collar top behind it', f(r.collar), '| helmet height hidden behind the collar', (r.hidden * 100).toFixed(0) + '%', '| helmet back points inside the plate', (r.inside * 100).toFixed(0) + '%', 'deepest', (r.deep * 100).toFixed(1) + ' cm');
    for (const [v, dy, pit, d, sy] of [['b', Math.PI, 0.05, 1.7, -0.3], ['q', Math.PI - 0.7, 0.05, 1.7, -0.3], ['s', -Math.PI / 2, 0.05, 2.0, -0.3], ['t', Math.PI, 0.75, 3.2, -0.15]]) {
      await p.evaluate(([dy, pit, d, sy]) => { const G = __dbg.gal; G.sx = 0; G.sy = sy; G.yaw = G.ry + dy; G.pitch = pit; G.dist = d; }, [dy, pit, d, sy]); await step(18); await p.screenshot({ path: O + n + v + '.png', clip: { x: 150, y: 100, width: 400, height: 480 } }); } }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
