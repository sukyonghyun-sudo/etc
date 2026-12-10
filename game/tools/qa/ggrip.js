// Left-hand grip in play (after the pose layers): distance from the left wrist to the two-handed grip point on the hilt, and the left elbow angle. usage: node ggrip.js clip1,clip2
const { open } = require('./lib'); const clips = process.argv[2].split(',');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart' });
  for (const n of clips) { await p.evaluate(n => { const P = __dbg.player; P.st = 'qa'; P.play(n, true, 0, 1); }, n); const out = [];
    for (let i = 0; i < 10; i++) { await step(4); out.push(await p.evaluate(() => { const P = __dbg.player, T = __dbg.THREE, by = {}; P.model.traverse(o => by[o.name] = o); P.root.updateMatrixWorld(true);
      const gl = new T.Matrix4().fromArray(__dbg.thr.gL), Lw = new T.Vector3().setFromMatrixPosition(by['palmL_031'].matrixWorld), loc = Lw.clone().applyMatrix4(by.Greatsword_joint.matrixWorld.clone().invert()); gl.elements[13] = Math.min(Math.max(loc.y, -0.36), __dbg.thr.gR[13] - 0.1); const g = new T.Matrix4().multiplyMatrices(by.Greatsword_joint.matrixWorld, gl); const W = new T.Vector3().setFromMatrixPosition(g), L = new T.Vector3().setFromMatrixPosition(by['palmL_031'].matrixWorld);
      const S = new T.Vector3().setFromMatrixPosition(by['upperarmL_027'].matrixWorld), E = new T.Vector3().setFromMatrixPosition(by['armL_028'].matrixWorld), H = new T.Vector3().setFromMatrixPosition(by['armL_028'].children[0].matrixWorld);
      const ang = Math.round(S.clone().sub(E).angleTo(H.clone().sub(E)) * 57.3); return L.distanceTo(W).toFixed(2) + '@' + ang + ' wristToForearmEnd ' + L.distanceTo(H).toFixed(2); })); }
    console.log(n.padEnd(8), out.map(x => x.split(' ')[0] + '/' + x.split(' ')[2]).join('  ')); }
  console.log('errors', errs.length); await b.close(); })();
