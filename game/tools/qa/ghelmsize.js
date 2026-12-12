// Helmet sizes against the body (12-12 user DM 18:59 "is that helmet size right?"): the hero standing in the gallery, every part's posed vertices in
// the hero's own frame: each helmet's width / height / depth against the shoulder span (pauldron to pauldron), the cuirass width and the figure's height.
// usage: node ghelmsize.js [extra query, e.g. '&helmr=0.45']
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (process.argv[2] || ''), width: 800, height: 600 });
  await step(8); await p.click('#tgal'); await step(10); await p.evaluate(() => { __dbg.gal.auto = false; });
  const setTo = async (k, l) => { for (let i = 0; i < 13; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === l) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } throw new Error('no ' + l); };
  const meas = () => p.evaluate(() => { const T = __dbg.THREE, L = __dbg.LOOK, pl = __dbg.player; pl.model.updateMatrixWorld(true); const inv = pl.root.matrixWorld.clone().invert(), v = new T.Vector3();
    const box = (objs, f) => { const bx = new T.Box3(); for (const o of objs) o.traverse(m => { if (!m.isMesh || !m.visible) return; let vis = true, n = m; while (n) { if (!n.visible) vis = false; n = n.parent; } if (!vis) return; const q = m.geometry.attributes.position, idx = m.geometry.index;
      const use = idx ? new Set(idx.array) : null; for (let i = 0; i < q.count; i++) { if (use && !use.has(i)) continue; v.fromBufferAttribute(q, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (!f || f(v)) bx.expandByPoint(v); } }); return bx; };
    const sk = n => L[n].meshes; const all = box([].concat(sk('helmet'), sk('body'), sk('arms'), sk('legs'), sk('clothes')).concat(Object.values(__dbg.HELM.m)));
    const bb = box(sk('body')), hb = box(sk('helmet').concat(Object.values(__dbg.HELM.m))), sh = box(sk('arms'), v => v.y > bb.max.y - (bb.max.y - bb.min.y) * 0.3);
    const s = b => b.getSize(new T.Vector3()); return { all: s(all).toArray(), cuirass: s(bb).toArray(), shoulder: s(sh).toArray(), helm: s(hb).toArray(), headY: hb.min.y, top: all.max.y, foot: all.min.y }; });
  await setTo('rar', '희귀'); await setTo('chest', '판금 흉갑');
  for (const [n, l] of [['h0', '통투구'], ['h1', '바서닛'], ['h2', '뿔 달린 면갑'], ['h3', '텅 빈 왕관']]) { await setTo('helm', l); await step(4); const r = await meas(); const f = x => x.toFixed(3);
    console.log(n, 'helm w', f(r.helm[0]), 'h', f(r.helm[1]), 'd', f(r.helm[2]), '| shoulder span', f(r.shoulder[0]), 'cuirass w', f(r.cuirass[0]), 'figure h', f(r.all[1]), '| w/shoulder', f(r.helm[0] / r.shoulder[0]), 'h/figure', f(r.helm[1] / r.all[1])); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
