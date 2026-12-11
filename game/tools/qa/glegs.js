// Leg joints through a move, in the hero's own frame (left, up, forward; metres from his root): hip, knee, ankle of each leg, the knee's bend, and whether the legs cross
// (left ankle to the right of the right one, or a knee on the wrong side of the body's centre line). usage: node glegs.js "s3@0" [frames=70] [from=30] [every=3]
const { open } = require('./lib'); const SEQ = (process.argv[2] || 's3@0').split(',').map(s => s.split('@')), NF = +(process.argv[3] || 70), F0 = +(process.argv[4] || 30), EV = +(process.argv[5] || 3);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart' });
  await p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.st = 'idle'; P.mp = P.maxMp = 1e4; for (const k in P.cds) P.cds[k] = 0; });
  await step(20); console.log('t     st   air   | L hip            knee           ankle        bend | R hip            knee           ankle        bend | flags');
  for (let i = 0; i < NF; i++) { for (const [k, t] of SEQ) if (Math.round(+t * 60) === i) await p.evaluate(k => __dbg.press(k), k); await step(1, 1 / 60); if (i < F0 || (i - F0) % EV) continue;
    const r = await p.evaluate(() => { const P = __dbg.player, T = __dbg.THREE, k = P.rig.tk, ry = P.root.rotation.y, w = o => { const v = new T.Vector3().setFromMatrixPosition(o.matrixWorld).sub(P.pos); return [Math.cos(ry) * v.x - Math.sin(ry) * v.z, v.y - (P.airY || 0), Math.sin(ry) * v.x + Math.cos(ry) * v.z]; };
      const leg = s => { const h = w(k['leg' + s]), n = w(k['leg2' + s]), a = w(k['foot' + s]), u = h.map((x, i) => x - n[i]), v = a.map((x, i) => x - n[i]), d = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
        return { h, n, a, bend: 180 - Math.acos(d / (Math.hypot(...u) * Math.hypot(...v))) * 57.3 }; };
      return { st: P.st, t: P.stT, air: P.airY || 0, L: leg('L'), R: leg('R') }; });
    const f = v => v.map(x => (x >= 0 ? ' ' : '') + x.toFixed(2)).join(' '), fl = [];
    if (r.L.a[0] < r.R.a[0]) fl.push('ankles crossed'); if (r.L.n[0] < r.R.n[0]) fl.push('knees crossed'); if (r.L.a[1] > 0.2 && r.air < 0.05) fl.push('L foot off ground'); if (r.R.a[1] > 0.2 && r.air < 0.05) fl.push('R foot off ground');
    console.log(`${r.t.toFixed(2)}  ${r.st.padEnd(4)} ${r.air.toFixed(2)}  | ${f(r.L.h)}  ${f(r.L.n)}  ${f(r.L.a)}  ${r.L.bend.toFixed(0).padStart(3)} | ${f(r.R.h)}  ${f(r.R.n)}  ${f(r.R.a)}  ${r.R.bend.toFixed(0).padStart(3)} | ${fl.join(', ')}`); }
  console.log('errors', errs.length); await b.close(); })();
