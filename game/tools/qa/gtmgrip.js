// Live check (12-12): is the templar's sword in his right fist while the gallery / the game plays a clip. Prints fist position, nearest and farthest sword vertex.
// usage: node gtmgrip.js [clip index=3] [query]
const { open } = require('./lib'); const [, , CI0, Q] = process.argv; const CI = CI0 || '3';
(async () => { const { b, p, errs, step } = await open({ query: Q || '?fixed', width: 600, height: 700 });
  await step(8); await p.click('#tgal'); await step(10); await p.evaluate(() => { __dbg.gal.auto = false; });
  const mt = (await p.$$eval('[data-gt]', bs => bs.map(b => b.dataset.gt))).find(t => t !== 'hero'); await p.evaluate(t => document.querySelector(`[data-gt="${t}"]`).click(), mt); await step(5);
  await p.evaluate(() => document.querySelector('[data-gk="templar"]').click()); await step(5); await p.evaluate(ci => document.querySelector(`[data-gc="${ci}"]`).click(), CI);
  for (let i = 0; i < 10; i++) { await step(3); console.log(await p.evaluate(() => { const T = __dbg.THREE, e = __dbg.gal.mon; e.model.updateMatrixWorld(true); let H = null, sw = [], G = null; e.model.traverse(o => { if (o.name === 'mixamorigRightHand_034') H = o; if (o.name === 'Greatsword_joint') G = o; if (o.isMesh) sw.push(o); });
      const hp = H.getWorldPosition(new T.Vector3()), out = [e.curName + '@' + e.cur.time.toFixed(2)];
      for (const m of sw) { const pos = m.geometry.attributes.position, v = new T.Vector3(); let lo = 1e9, hi = 0; for (let k = 0; k < pos.count; k += 3) { m.getVertexPosition(k, v); m.localToWorld(v); const d = v.distanceTo(hp); lo = Math.min(lo, d); hi = Math.max(hi, d); } out.push(m.name + ' near ' + lo.toFixed(2) + ' far ' + hi.toFixed(2) + (m.isSkinnedMesh ? ' skinned' : ' rigid<' + m.parent.name)); }
      out.push('joint-hand ' + G.getWorldPosition(new T.Vector3()).distanceTo(hp).toFixed(2)); return out.join(' | '); })); }
  console.log('errors', errs.length); await b.close(); })();
