// How far the left palm is from the sword's grip line through each two-handed clip (metres, game scale). usage: node ghand.js clip1,clip2
const { open } = require('./lib'); const clips = process.argv[2].split(',');
(async () => { const { b, p, errs } = await open({ query: '?fixed&nostart' });
  for (const n of clips) { const r = await p.evaluate(n => { const P = __dbg.player, T = __dbg.THREE; P.st = 'qa'; P.play(n, false, 0, 0); const c = P.cur, d = c.getClip().duration; let sw = null, pl = null, pr = null;
      P.model.traverse(o => { if (o.name === 'Greatsword_joint') sw = o; if (o.name === 'palmL_031') pl = o; if (o.name === 'palmR_056') pr = o; }); const out = [];
      for (let t = 0; t <= d; t += d / 12) { c.time = t; P.mx.update(0); P.root.updateMatrixWorld(true); const a = new T.Vector3(0, -0.45, 0).applyMatrix4(sw.matrixWorld), g = new T.Vector3(0, 0.3, 0).applyMatrix4(sw.matrixWorld);
        const L = new T.Vector3().setFromMatrixPosition(pl.matrixWorld), R = new T.Vector3().setFromMatrixPosition(pr.matrixWorld); const line = new T.Line3(a, g), q = new T.Vector3(); line.closestPointToPoint(L, true, q);
        out.push(L.distanceTo(q).toFixed(2) + '/' + L.distanceTo(R).toFixed(2)); } return out.join(' '); }, n); console.log(n.padEnd(10), 'left palm to grip / to right palm:', r); }
  console.log('errors', errs.length); await b.close(); })();
