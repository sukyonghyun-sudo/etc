// Where each helmet sits on the head (12-12 user DM 19:15 "is the crown too low?"): the hero standing, posed vertices in his own frame: each helmet's
// top and bottom against the head joint, the neck joint and the knight's own helm (the head it was made for), and close-ups front / side / back.
// usage: node gcrown.js outDir
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (process.argv[3] || ''), width: 700, height: 900 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  const setTo = async (k, l) => { for (let i = 0; i < 13; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === l) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } throw new Error('no ' + l); };
  await setTo('rar', '희귀'); await setTo('chest', '판금 흉갑');
  const meas = () => p.evaluate(() => { const T = __dbg.THREE, L = __dbg.LOOK, pl = __dbg.player; pl.model.updateMatrixWorld(true); const inv = pl.root.matrixWorld.clone().invert(), v = new T.Vector3();
    const box = (objs, any) => { const bx = new T.Box3(); for (const o of objs) o.traverse(m => { if (!m.isMesh) return; let vis = true, n = m; while (n) { if (!n.visible) vis = false; n = n.parent; } if (!vis && !any) return; const q = m.geometry.attributes.position;
      for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); bx.expandByPoint(v); } }); return bx; };
    const own = box(L.helmet.meshes, true), worn = box(L.helmet.meshes.concat(Object.values(__dbg.HELM.m)));
    const sk = L.helmet.meshes.find(m => m.isSkinnedMesh).skeleton, jp = n => { const bn = sk.bones.find(x => new RegExp('^' + n, 'i').test(x.name)); return bn ? bn.getWorldPosition(new T.Vector3()).applyMatrix4(inv).y : null; };
    const body = box(L.body.meshes, true); return { own: [own.min.y, own.max.y], worn: [worn.min.y, worn.max.y], head: jp('head'), neck: jp('neck'), cuirassTop: body.max.y, wornZ: [worn.min.z, worn.max.z], ownZ: [own.min.z, own.max.z] }; });
  for (const [n, l] of [['h0', '통투구'], ['h1', '바서닛'], ['h2', '뿔 달린 면갑'], ['h3', '텅 빈 왕관']].filter(x => !process.argv[4] || process.argv[4].split(',').includes(x[0]))) { await setTo('helm', l); await step(4); const r = await meas(); const f = x => x == null ? '-' : x.toFixed(3);
    const hh = r.own[1] - r.own[0]; console.log(n, 'worn top', f(r.worn[1]), 'bottom', f(r.worn[0]), '| own helm top', f(r.own[1]), 'bottom', f(r.own[0]), '| head joint', f(r.head), 'neck joint', f(r.neck), 'cuirass top', f(r.cuirassTop),
      '| top vs own top', f(r.worn[1] - r.own[1]), 'bottom vs own bottom', f(r.worn[0] - r.own[0]), '(own helm height', f(hh) + ')');
    for (const [v, dy] of [['f', 0], ['s', 0.8], ['b', Math.PI]]) { await p.evaluate(dy => { const G = __dbg.gal; G.sx = 0; G.sy = -0.3; G.yaw = G.ry + dy; G.pitch = 0.05; G.dist = 1.6; }, dy); await step(18); await p.screenshot({ path: O + n + v + '.png', clip: { x: 150, y: 120, width: 400, height: 460 } }); } }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
