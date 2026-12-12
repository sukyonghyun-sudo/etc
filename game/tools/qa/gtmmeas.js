// Templar clips: right-hand speed over time (strike impact), hips height (fall phases) and walk ground speed at 1x. usage: node gtmmeas.js [query]
const { open } = require('./lib'); const [, , Q] = process.argv;
(async () => { const { b, p, errs, step } = await open({ query: Q || '?fixed', width: 500, height: 500 }); await step(8);
  const r = await p.evaluate(() => { const T = __dbg.THREE, e = __dbg.spawnEnemy('templar'); e.st = 'gal'; const out = {}; const by = {}; e.model.traverse(o => { by[o.name] = o; });
    const H = by.mixamorigRightHand_034, P = by.mixamorigHips_01, FL = by.mixamorigLeftFoot_057, FR = by.mixamorigRightFoot_062, v = new T.Vector3(), w = new T.Vector3();
    for (const n of ['Attack1', 'Attack2', 'Death', 'Walk', 'Idle']) { const c = e.clip(n), mx = new T.AnimationMixer(e.model), a = mx.clipAction(c); a.play(); const rows = []; let last = null;
      for (let t = 0; t <= c.duration + 1e-6; t += 1 / 30) { mx.setTime(t); e.root.updateMatrixWorld(true); H.getWorldPosition(v); const hip = P.getWorldPosition(new T.Vector3()); const fl = FL.getWorldPosition(new T.Vector3()), fr = FR.getWorldPosition(new T.Vector3());
        const sp = last ? v.distanceTo(last) * 30 : 0; last = v.clone(); rows.push([+t.toFixed(2), +sp.toFixed(1), +(v.y).toFixed(2), +hip.y.toFixed(2), +fl.y.toFixed(2), +fr.y.toFixed(2), +fl.z.toFixed(2), +fr.z.toFixed(2), +fl.x.toFixed(2), +fr.x.toFixed(2)]); }
      a.stop(); mx.uncacheRoot(e.model); out[n] = { dur: +c.duration.toFixed(2), rows }; }
    return out; });
  for (const n in r) { const R = r[n].rows; console.log('==', n, 'dur', r[n].dur);
    if (/Attack/.test(n)) { const top = R.slice().sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0] + 's:' + x[1]); console.log(' hand speed peaks', top.join(' ')); console.log(' t/speed/handY', R.filter((_, i) => i % 3 === 0).map(x => x[0] + ':' + x[1] + '/' + x[2]).join(' ')); }
    if (n === 'Death' || n === 'Idle') console.log(' t/hipY', R.filter((_, i) => i % 3 === 0).map(x => x[0] + ':' + x[3]).join(' '));
    if (n === 'Walk') { // planted foot: the lower one; its speed against the body = ground speed at 1x
      const sp = []; for (let i = 1; i < R.length; i++) { const lo = R[i][4] < R[i][5] ? 0 : 1; const a = R[i], z = R[i - 1]; const dx = (a[8 + lo] - z[8 + lo]), dz = (a[6 + lo] - z[6 + lo]); if (Math.min(a[4], a[5]) < Math.min(...R.map(x => Math.min(x[4], x[5]))) + 0.03) sp.push(Math.hypot(dx, dz) * 30); }
      sp.sort((a, b) => a - b); console.log(' planted-foot speed median', sp[sp.length >> 1].toFixed(2), 'm/s, n', sp.length, ' footY L/R', R.filter((_, i) => i % 3 === 0).map(x => x[0] + ':' + x[4] + '/' + x[5]).join(' ')); } }
  console.log('errors', errs.length); await b.close(); })();
