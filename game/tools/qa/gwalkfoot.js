// Hero foot speed: plays a hero clip in place and measures how fast the planted foot travels backwards (m/s at timeScale 1).
// The no-slide playback rate for a ground speed v is v / that speed. usage: node gwalkfoot.js "MG Walk" "MG Run"
const { open } = require('./lib'); const clips = process.argv.slice(2);
(async () => { const { b, p, errs } = await open({ query: '?fixed&nostart' });
  const r = await p.evaluate(async (clips) => { const P = __dbg.player, V = new __dbg.THREE.Vector3(), out = [];
    const feet = []; P.model.traverse(o => { if (o.isBone && /foot/i.test(o.name) && !/toe|end|top|index|ball|ik/i.test(o.name)) feet.push(o); });
    for (const clip of clips) { P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.st = 'qa'; P.play(clip, true, 0, 0); const d = P.cur.getClip().duration, dt = 1 / 120, tr = feet.map(() => []);
      for (let t = 0; t < d * 2; t += dt) { P.cur.time = t % d; P.mx.update(0); P.root.updateMatrixWorld(true); feet.forEach((f, j) => { f.getWorldPosition(V); tr[j].push([V.z, V.y]); }); }
      const sp = []; tr.forEach(t => { const ys = t.map(q => q[1]), mn = Math.min(...ys), mx = Math.max(...ys); for (let i = 1; i < t.length; i++) if (t[i][1] < mn + (mx - mn) * 0.12 && Math.abs(t[i][0] - t[i - 1][0]) < 0.05) sp.push(-(t[i][0] - t[i - 1][0]) / dt); });
      sp.sort((x, y) => x - y); const med = sp[Math.floor(sp.length / 2)] || 0, q1 = sp[Math.floor(sp.length / 4)] || 0, q3 = sp[Math.floor(sp.length * 3 / 4)] || 0;
      out.push({ clip, dur: +d.toFixed(2), feet: feet.map(f => f.name).join('|'), vFoot: +med.toFixed(2), q1: +q1.toFixed(2), q3: +q3.toFixed(2) }); }
    return out; }, clips);
  for (const o of r) console.log(JSON.stringify(o)); console.log('errors', errs.length, errs.slice(0, 2).join(' / ')); await b.close(); })();
