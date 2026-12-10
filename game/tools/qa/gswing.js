// Swing segments of a hero clip (clip time, hero's own frame): where the blade tip moves fast, how far it reaches, how wide the arc is,
// how the hips turn, and whether both hands stay on the hilt. For picking and cutting attack clips.
// usage: node gswing.js clip1,clip2 [speedThreshold=5]
const { open } = require('./lib'); const clips = process.argv[2].split(','), TH = +(process.argv[3] || 5);
(async () => { const { b, p, errs } = await open({ query: '?fixed&nostart' });
  for (const n of clips) { const r = await p.evaluate(n => { const P = __dbg.player, T = __dbg.THREE; P.st = 'qa'; P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.play(n, false, 0, 0); const c = P.cur, d = c.getClip().duration;
      let sw = null, hb = null, wl = null, wr = null; P.model.traverse(o => { if (o.name === 'Greatsword_joint') sw = o; if (/^spine.1_013$/.test(o.name)) hb = o; if (/^palm.?L/.test(o.name)) wl = o; if (/^palm.?R/.test(o.name)) wr = o; });
      const Q = new T.Quaternion(), E = new T.Euler(), out = []; let prev = null;
      for (let t = 0; t <= d + 1e-6; t += 1 / 30) { c.time = t; P.mx.update(0); P.root.updateMatrixWorld(true); const tip = P.root.worldToLocal(new T.Vector3(0, 1.5, 0).applyMatrix4(sw.matrixWorld)); const hip = P.root.worldToLocal(new T.Vector3().setFromMatrixPosition(hb.matrixWorld));
        hb.getWorldQuaternion(Q); E.setFromQuaternion(Q, 'YXZ'); const hands = new T.Vector3().setFromMatrixPosition(wl.matrixWorld).distanceTo(new T.Vector3().setFromMatrixPosition(wr.matrixWorld));
        out.push({ tx: tip.x, ty: tip.y, tz: tip.z, hx: hip.x, hz: hip.z, t, v: prev ? tip.distanceTo(prev) * 30 : 0, ang: Math.atan2(tip.x, tip.z) * 57.3, reach: Math.hypot(tip.x - hip.x, tip.z - hip.z), y: tip.y, yaw: E.y * 57.3, hands }); prev = tip; }
      return { d, out }; }, n);
    const o = r.out; if (process.env.DUMP) require('fs').writeFileSync(process.env.DUMP + '/' + n.replace(/\W+/g, '_') + '.json', JSON.stringify(o)); console.log(`\n${n} dur ${r.d.toFixed(2)}`); const segs = []; let s = null;
    o.forEach((f, i) => { if (f.v > TH) { if (!s) s = { a: i }; s.z = i; } else if (s && i - s.z > 2) { segs.push(s); s = null; } }); if (s) segs.push(s);
    for (const g of segs) { const fr = o.slice(g.a, g.z + 1); if (fr.length < 3) continue; const pk = fr.reduce((a, b) => b.v > a.v ? b : a); let sweep = 0; for (let i = 1; i < fr.length; i++) { let da = fr[i].ang - fr[i - 1].ang; if (da > 180) da -= 360; if (da < -180) da += 360; sweep += da; }
      console.log(`  swing ${o[g.a].t.toFixed(2)}-${o[g.z].t.toFixed(2)} s  peak ${pk.v.toFixed(1)} m/s at ${pk.t.toFixed(2)}  arc ${sweep.toFixed(0)}°  tip y ${fr[0].y.toFixed(1)}→${fr[fr.length - 1].y.toFixed(1)}  reach max ${Math.max(...fr.map(f => f.reach)).toFixed(2)} m  hip yaw ${fr[0].yaw.toFixed(0)}→${fr[fr.length - 1].yaw.toFixed(0)}  hands max ${Math.max(...fr.map(f => f.hands)).toFixed(2)} m`); }
    console.log('  per 0.1 s  t:speed/yaw/hands  ' + o.filter((f, i) => i % 3 === 0).map(f => `${f.t.toFixed(1)}:${f.v.toFixed(0)}/${f.yaw.toFixed(0)}/${f.hands.toFixed(2)}`).join(' ')); }
  console.log('errors', errs.length); await b.close(); })();
