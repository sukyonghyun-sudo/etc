// Blade-tip speed through a hero clip (clip time, in the hero's own frame): finds the impact (fastest point) and the swing direction, for the ATK table.
// usage: node gtip.js clip1,clip2,...
const { open } = require('./lib'); const clips = process.argv[2].split(',');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart' });
  for (const n of clips) { const r = await p.evaluate(n => { const P = __dbg.player, T = __dbg.THREE; P.st = 'qa'; P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.play(n, false, 0, 0); const c = P.cur, d = c.getClip().duration; let sw = null; P.model.traverse(o => { if (o.name === 'Greatsword_joint') sw = o; });
      const out = []; let prev = null; for (let t = 0; t <= d + 1e-6; t += 1 / 60) { c.time = t; P.mx.update(0); P.root.updateMatrixWorld(true); const tip = new T.Vector3(0, 1.5, 0).applyMatrix4(sw.matrixWorld); const loc = P.root.worldToLocal(tip.clone());
        if (prev) out.push({ t: +t.toFixed(3), v: +(loc.distanceTo(prev) * 60).toFixed(2), x: +loc.x.toFixed(2), y: +loc.y.toFixed(2), z: +loc.z.toFixed(2) }); prev = loc; } return { d, out }; }, n);
    const pk = r.out.reduce((a, b) => b.v > a.v ? b : a); const i = r.out.indexOf(pk); const a = r.out[Math.max(0, i - 4)], z = r.out[Math.min(r.out.length - 1, i + 4)];
    console.log(n, 'dur', r.d.toFixed(2), 'peak tip speed', pk.v, 'm/s at', pk.t, 's; tip from', [a.x, a.y, a.z], 'to', [z.x, z.y, z.z], '(x = hero left, z = forward)');
    console.log('   speed per frame:', r.out.map(o => o.v.toFixed(0)).join(' ')); }
  console.log('errors', errs.length); await b.close(); })();
