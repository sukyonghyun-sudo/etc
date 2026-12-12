// The knight's sword in his hand through every clip (12-13, user DM 02:35 "not holding the sword properly"): distance from the sword joint to the right hand.
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (process.env.XQ || ''), width: 400, height: 400 }); await step(8);
  const r = await p.evaluate(k => { __dbg.holdWaves(); const T = __dbg.THREE, e = __dbg.spawnEnemy(k); e.pos.set(0, 0, 9); e.st = 'gal'; let sw = null, h = null;
    e.model.traverse(o => { if (!sw && /^Greatsword_joint/i.test(o.name)) sw = o; if (!h && o.isBone && /(RightHand|R_wrist)(_\d+)?$/.test(o.name)) h = o; });
    if (!sw || !h) return { sw: !!sw, h: h && h.name }; const out = {}, a = new T.Vector3(), c = new T.Vector3();
    for (const cl of e.tp.g.animations) { const mx = new T.AnimationMixer(e.model), ac = mx.clipAction(cl); ac.play(); const ds = [];
      for (let k = 0; k <= 12; k++) { mx.setTime(cl.duration * k / 12); e.model.updateMatrixWorld(true); e.applyFix && e.applyFix(0.016); e.model.updateMatrixWorld(true); a.setFromMatrixPosition(sw.matrixWorld); c.setFromMatrixPosition(h.matrixWorld); ds.push(+a.distanceTo(c).toFixed(2)); }
      ac.stop(); mx.uncacheRoot(e.model); out[cl.name] = ds.join(' '); }
    return { sw: sw.name, parent: sw.parent.name, h: h.name, out }; }, process.argv[2] || 'knight');
  console.log(JSON.stringify(r, null, 1)); console.log('errors', errs.length); await b.close(); })();
